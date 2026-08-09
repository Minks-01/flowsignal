import type { WorkflowConfig } from '../config/types';
import type { Dataset, WorkflowItem } from '../dataset/types';
import { MS_PER_DAY, daysBetween, mean, median } from './stats';
import type { AggregationResult, KpiRaw, StageAggregate, StuckItem } from './types';

interface Snapshot {
  stageId: string;
  enteredAt: Date;
}

/** Where an item was, at a given point in time — reconstructed from its history. */
function stateAtTime(item: WorkflowItem, t: Date): Snapshot | null {
  let result: Snapshot | null = null;
  for (const visit of item.history) {
    if (visit.enteredAt > t) break;
    result = { stageId: visit.stageId, enteredAt: visit.enteredAt };
  }
  return result;
}

function completedAt(item: WorkflowItem, finalStageId: string): Date | null {
  if (!item.isComplete) return null;
  const finalVisit = item.history.find((v) => v.stageId === finalStageId);
  return finalVisit ? finalVisit.enteredAt : null;
}

/**
 * Turns a raw dataset into the reusable workflow metrics described in the
 * architecture doc: active work, throughput, cycle time, stage conversion,
 * aging, relative stuck detection, bottleneck score, and period-over-period
 * comparison. This is the only layer allowed to contain business logic —
 * the UI just renders whatever comes out of here (via the metrics layer).
 */
export function aggregate(dataset: Dataset, config: WorkflowConfig): AggregationResult {
  const { items, now } = dataset;
  const stages = [...config.stages].sort((a, b) => a.order - b.order);
  const finalStageId = stages[stages.length - 1].id;
  const periodLengthDays = config.periodLengthDays;

  const currentEnd = now;
  const currentStart = new Date(now.getTime() - periodLengthDays * MS_PER_DAY);
  const previousEnd = currentStart;
  const previousStart = new Date(currentStart.getTime() - periodLengthDays * MS_PER_DAY);

  // Historical durations per stage, drawn from every completed visit ever
  // recorded (not just currently active items) so the "typical duration"
  // has a reasonable sample size and reflects real completed work.
  const completedDurationsByStage = new Map<string, number[]>();
  for (const item of items) {
    for (const visit of item.history) {
      if (visit.exitedAt === null) continue;
      const days = daysBetween(visit.enteredAt, visit.exitedAt);
      const arr = completedDurationsByStage.get(visit.stageId) ?? [];
      arr.push(days);
      completedDurationsByStage.set(visit.stageId, arr);
    }
  }

  const medianByStage = new Map<string, number | null>();
  for (const stage of stages) {
    medianByStage.set(stage.id, median(completedDurationsByStage.get(stage.id) ?? []));
  }

  function stuckThreshold(stageId: string): number | null {
    const m = medianByStage.get(stageId) ?? null;
    return m === null ? null : m * config.stuckMultiplier;
  }

  function isStuckAt(stageId: string, waitDays: number): boolean {
    const threshold = stuckThreshold(stageId);
    return threshold !== null && waitDays > threshold;
  }

  // Wait time snapshots "now" and "previous period end", per stage, for
  // items that were actively sitting there at that moment.
  function waitSnapshotsAt(t: Date): Map<string, number[]> {
    const byStage = new Map<string, number[]>();
    for (const item of items) {
      const snap = stateAtTime(item, t);
      if (!snap || snap.stageId === finalStageId) continue;
      const wait = daysBetween(snap.enteredAt, t);
      const arr = byStage.get(snap.stageId) ?? [];
      arr.push(wait);
      byStage.set(snap.stageId, arr);
    }
    return byStage;
  }

  const waitsNow = waitSnapshotsAt(currentEnd);
  const waitsPrevious = waitSnapshotsAt(previousEnd);

  // Durations of visits that *finished* within a window — used for the
  // trend signal. This reflects how long the stage is currently taking for
  // items actually flowing through it, rather than being diluted by
  // long-since-abandoned items that have been sitting since week one.
  function exitDurationsIn(stageId: string, start: Date, end: Date): number[] {
    const durations: number[] = [];
    for (const item of items) {
      for (const visit of item.history) {
        if (visit.stageId !== stageId || visit.exitedAt === null) continue;
        if (visit.exitedAt > start && visit.exitedAt <= end) {
          durations.push(daysBetween(visit.enteredAt, visit.exitedAt));
        }
      }
    }
    return durations;
  }

  // --- Per-stage aggregates -------------------------------------------
  const stageAggregates: StageAggregate[] = stages.map((stage) => {
    const isLast = stage.id === finalStageId;
    const enteredCount = items.filter((it) => it.history.some((v) => v.stageId === stage.id)).length;
    const exitedCount = items.filter((it) =>
      it.history.some((v) => v.stageId === stage.id && v.exitedAt !== null),
    ).length;

    const itemCount = items.filter((it) => it.currentStageId === stage.id).length;
    const avgDurationDays = mean(completedDurationsByStage.get(stage.id) ?? []);
    const medianDurationDays = medianByStage.get(stage.id) ?? null;
    const threshold = stuckThreshold(stage.id);

    const stuckCount = isLast
      ? 0
      : items.filter((it) => it.currentStageId === stage.id && !it.isComplete).filter((it) => {
          const wait = daysBetween(it.history[it.history.length - 1].enteredAt, now);
          return isStuckAt(stage.id, wait);
        }).length;

    const exitDurationsCurrent = exitDurationsIn(stage.id, currentStart, currentEnd);
    const exitDurationsPrevious = exitDurationsIn(stage.id, previousStart, previousEnd);
    const avgExitCurrent = mean(exitDurationsCurrent);
    const avgExitPrevious = mean(exitDurationsPrevious);

    let waitTrendPct: number | null = null;
    if (
      exitDurationsCurrent.length >= 3 &&
      exitDurationsPrevious.length >= 3 &&
      avgExitCurrent !== null &&
      avgExitPrevious !== null &&
      avgExitPrevious > 0
    ) {
      // Preferred signal: are completed transits actually taking longer?
      waitTrendPct = ((avgExitCurrent - avgExitPrevious) / avgExitPrevious) * 100;
    } else {
      // Fall back to comparing snapshots of who's currently waiting, when
      // there isn't enough completed-transit volume in one of the windows.
      const avgWaitNow = mean(waitsNow.get(stage.id) ?? []);
      const avgWaitPrevious = mean(waitsPrevious.get(stage.id) ?? []);
      waitTrendPct =
        avgWaitNow !== null && avgWaitPrevious !== null && avgWaitPrevious > 0
          ? ((avgWaitNow - avgWaitPrevious) / avgWaitPrevious) * 100
          : null;
    }

    return {
      stageId: stage.id,
      stageName: stage.name,
      order: stage.order,
      itemCount,
      conversionRate: isLast ? null : enteredCount > 0 ? exitedCount / enteredCount : null,
      avgDurationDays,
      medianDurationDays,
      stuckThresholdDays: threshold,
      stuckCount,
      waitTrendPct,
      isBottleneck: false, // set below
    };
  });

  // --- Bottleneck score --------------------------------------------------
  // Weighted blend of: how much of the stage is stuck, how much it leaks
  // (drop-off), and whether the wait is trending worse. Excludes the
  // terminal stage — there's nothing to wait for after it.
  let bottleneckStageId: string | null = null;
  let bestScore = -Infinity;
  for (const agg of stageAggregates) {
    if (agg.stageId === finalStageId) continue;
    const stuckRatio = agg.itemCount > 0 ? agg.stuckCount / agg.itemCount : 0;
    const dropRatio = agg.conversionRate !== null ? 1 - agg.conversionRate : 0;
    const trendRatio = agg.waitTrendPct !== null ? Math.min(Math.max(agg.waitTrendPct, 0), 200) / 200 : 0;
    const score = stuckRatio * 0.45 + dropRatio * 0.35 + trendRatio * 0.2;
    if (score > bestScore) {
      bestScore = score;
      bottleneckStageId = agg.stageId;
    }
  }
  for (const agg of stageAggregates) {
    agg.isBottleneck = agg.stageId === bottleneckStageId;
  }

  // --- Stuck items list ---------------------------------------------------
  const stageNameById = new Map(stages.map((s) => [s.id, s.name]));
  const stuckItems: StuckItem[] = items
    .filter((it) => !it.isComplete)
    .map((it) => {
      const lastVisit = it.history[it.history.length - 1];
      const daysWaiting = daysBetween(lastVisit.enteredAt, now);
      return { item: it, stageId: lastVisit.stageId, daysWaiting };
    })
    .filter(({ stageId, daysWaiting }) => isStuckAt(stageId, daysWaiting))
    .sort((a, b) => b.daysWaiting - a.daysWaiting)
    .map(({ item, stageId, daysWaiting }) => ({
      id: item.id,
      stageId,
      stageName: stageNameById.get(stageId) ?? stageId,
      daysWaiting: Math.round(daysWaiting),
      blockedReason: item.blockedReason,
    }));

  const blockedReasonCounts = new Map<string, number>();
  for (const s of stuckItems) {
    if (!s.blockedReason) continue;
    blockedReasonCounts.set(s.blockedReason, (blockedReasonCounts.get(s.blockedReason) ?? 0) + 1);
  }
  const blockedReasonBreakdown = [...blockedReasonCounts.entries()]
    .map(([reason, count]) => ({ reason, count }))
    .sort((a, b) => b.count - a.count);

  // --- KPIs ----------------------------------------------------------------
  function activeWorkAt(t: Date): number {
    return items.filter((it) => {
      const snap = stateAtTime(it, t);
      return snap !== null && snap.stageId !== finalStageId;
    }).length;
  }

  function throughputIn(start: Date, end: Date): number {
    return items.filter((it) => {
      const c = completedAt(it, finalStageId);
      return c !== null && c > start && c <= end;
    }).length;
  }

  function avgCycleTimeIn(start: Date, end: Date): number {
    const durations = items
      .map((it) => {
        const c = completedAt(it, finalStageId);
        if (c === null || c <= start || c > end) return null;
        return daysBetween(it.history[0].enteredAt, c);
      })
      .filter((v): v is number => v !== null);
    return mean(durations) ?? 0;
  }

  function stuckPctAt(t: Date): number {
    const active = activeWorkAt(t);
    if (active === 0) return 0;
    const waits = waitSnapshotsAt(t);
    let stuckCount = 0;
    for (const [stageId, arr] of waits) {
      stuckCount += arr.filter((w) => isStuckAt(stageId, w)).length;
    }
    return (stuckCount / active) * 100;
  }

  const kpis: KpiRaw[] = [
    { id: 'activeWork', current: activeWorkAt(currentEnd), previous: activeWorkAt(previousEnd) },
    {
      id: 'throughput',
      current: throughputIn(currentStart, currentEnd),
      previous: throughputIn(previousStart, previousEnd),
    },
    {
      id: 'avgCycleTime',
      current: avgCycleTimeIn(currentStart, currentEnd),
      previous: avgCycleTimeIn(previousStart, previousEnd),
    },
    { id: 'stuckPct', current: stuckPctAt(currentEnd), previous: stuckPctAt(previousEnd) },
  ];

  return {
    stages: stageAggregates,
    kpis,
    stuckItems,
    blockedReasonBreakdown,
    bottleneckStageId,
    period: { lengthDays: periodLengthDays, currentStart, currentEnd, previousStart, previousEnd },
  };
}
