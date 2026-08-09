import { aggregate } from '../aggregation/aggregate';
import { daysBetween } from '../aggregation/stats';
import type { KpiId } from '../aggregation/types';
import type { WorkflowConfig } from '../config/types';
import type { Dataset } from '../dataset/types';
import { formatDays, formatInt, formatPct, formatSignedPct } from '../lib/format';
import { buildInsight } from './buildInsight';
import type { ChangeDirection, DashboardMetrics, KpiView, StageView, StuckItemView } from './types';

function capitalize(word: string): string {
  return word.charAt(0).toUpperCase() + word.slice(1);
}

/** Weeks between the earliest item's start and "now" — read from the data, not a fixed constant. */
function computeSampleWeeks(dataset: Dataset): number {
  let earliest: Date | null = null;
  for (const item of dataset.items) {
    const first = item.history[0]?.enteredAt;
    if (first && (earliest === null || first < earliest)) earliest = first;
  }
  if (!earliest) return 0;
  return Math.round(daysBetween(earliest, dataset.now) / 7);
}

interface KpiMeta {
  label: string;
  description: string;
  goodDirection: 'up' | 'down' | null;
  format: (n: number) => string;
}

/**
 * KPI copy is generic across domains but reads naturally for this one
 * because it's parameterized by the config's item noun and stage names,
 * rather than hardcoding "customer" / "onboarding".
 */
function buildKpiMeta(config: WorkflowConfig): Record<KpiId, KpiMeta> {
  const sortedStages = [...config.stages].sort((a, b) => a.order - b.order);
  const firstStage = sortedStages[0];
  const lastStage = sortedStages[sortedStages.length - 1];
  const nounCap = capitalize(config.itemNounPlural);

  return {
    activeWork: {
      label: 'Active work',
      description: `${nounCap} currently moving through the workflow`,
      goodDirection: null,
      format: formatInt,
    },
    throughput: {
      label: 'Throughput',
      description: `${nounCap} who completed the workflow during this period`,
      goodDirection: 'up',
      format: formatInt,
    },
    avgCycleTime: {
      label: 'Average cycle time',
      description: `Average time from "${firstStage.name}" to "${lastStage.name}"`,
      goodDirection: 'down',
      format: formatDays,
    },
    stuckPct: {
      label: 'Waiting too long',
      // Names the actual threshold (config.stuckMultiplier) instead of the
      // vaguer "longer than expected" — so the number is interpretable
      // without needing to know the underlying rule already.
      description: `${nounCap} currently waiting more than ${config.stuckMultiplier}× the typical time for their stage`,
      goodDirection: 'down',
      format: (n) => formatPct(n),
    },
  };
}

function changeDirectionOf(current: number, previous: number): ChangeDirection {
  if (Math.abs(current - previous) < 1e-9) return 'flat';
  return current > previous ? 'up' : 'down';
}

function buildKpiView(id: KpiId, current: number, previous: number, meta: KpiMeta): KpiView {
  const direction = changeDirectionOf(current, previous);
  const pct = previous !== 0 ? ((current - previous) / previous) * 100 : current === 0 ? 0 : null;

  const changeLabel =
    pct === null
      ? 'new this period'
      : direction === 'flat'
        ? 'no change vs. last period'
        : `${formatSignedPct(pct)} vs. last period`;

  const isGoodChange =
    meta.goodDirection === null || direction === 'flat' || pct === null
      ? null
      : direction === meta.goodDirection;

  return {
    id,
    label: meta.label,
    description: meta.description,
    value: meta.format(current),
    changeLabel,
    changeDirection: direction,
    isGoodChange,
  };
}

/**
 * The only function the UI layer calls. Combines config + dataset through
 * aggregation and hands back a display-ready model — no further computation
 * should happen in components.
 */
export function buildDashboardMetrics(dataset: Dataset, config: WorkflowConfig): DashboardMetrics {
  const result = aggregate(dataset, config);
  const kpiMeta = buildKpiMeta(config);

  const kpis = result.kpis.map((k) => buildKpiView(k.id, k.current, k.previous, kpiMeta[k.id]));

  const descriptionByStageId = new Map(config.stages.map((s) => [s.id, s.description]));

  const stages: StageView[] = result.stages.map((s, i) => {
    // Conversion must always name where items actually went — never a bare
    // percentage — per docs/metric-dictionary.md. The destination is read
    // from the next configured stage, never hardcoded.
    const nextStage = result.stages[i + 1];
    // The terminal stage has no next stage, so conversion and duration are
    // undefined for it, not "—": neither metric applies to a workflow's
    // outcome stage, so we show nothing there rather than an empty field.
    const isTerminal = !nextStage;

    return {
      id: s.stageId,
      name: s.stageName,
      description: descriptionByStageId.get(s.stageId) ?? '',
      itemCount: s.itemCount,
      conversionValueLabel: isTerminal || s.conversionRate === null ? null : formatPct(s.conversionRate * 100),
      conversionDestination: isTerminal || s.conversionRate === null ? null : nextStage.stageName,
      // "Typical duration" uses the median, not the mean — long-running
      // items (e.g. a stalled bottleneck) would otherwise distort it.
      typicalDurationLabel:
        isTerminal || s.medianDurationDays === null ? null : formatDays(s.medianDurationDays),
      isBottleneck: s.isBottleneck,
      stuckCount: s.stuckCount,
    };
  });

  const stuckItems: StuckItemView[] = result.stuckItems.slice(0, 8).map((it) => ({
    id: it.id,
    stageName: it.stageName,
    daysWaitingLabel: `${it.daysWaiting} day${it.daysWaiting === 1 ? '' : 's'}`,
    blockedReason: it.blockedReason ?? 'No reason recorded',
  }));

  const totalStuck = result.stuckItems.length;
  const blockedReasonBreakdown = result.blockedReasonBreakdown.map((b) => ({
    reason: b.reason,
    count: b.count,
    pct: totalStuck > 0 ? Math.round((b.count / totalStuck) * 100) : 0,
  }));

  const bottleneck = result.stages.find((s) => s.stageId === result.bottleneckStageId);

  const stageCount = config.stages.length;
  const sampleWeeks = computeSampleWeeks(dataset);
  const sampleSummary = `${stageCount} stage${stageCount === 1 ? '' : 's'} · ${sampleWeeks}-week sample · ${dataset.items.length} ${config.itemNounPlural}`;

  return {
    workflowTitle: config.title,
    workflowDescription: config.description,
    periodLengthDays: config.periodLengthDays,
    periodLabel: `Last ${config.periodLengthDays} days vs. previous ${config.periodLengthDays} days`,
    sampleSummary,
    itemNounSingular: config.itemNounSingular,
    itemNounPlural: config.itemNounPlural,
    kpis,
    stages,
    decision: {
      insight: buildInsight(result, config),
      bottleneckStageName: bottleneck && bottleneck.stuckCount > 0 ? bottleneck.stageName : null,
      stuckItems,
      blockedReasonBreakdown,
    },
  };
}
