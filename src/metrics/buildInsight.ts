import type { AggregationResult } from '../aggregation/types';
import type { WorkflowConfig } from '../config/types';
import { formatPct } from '../lib/format';
import type { DecisionInsight } from './types';

function capitalize(word: string): string {
  return word.charAt(0).toUpperCase() + word.slice(1);
}

/**
 * Turns the computed aggregates into a decision-ready insight, split into
 * parts a reader can scan without interpreting the charts themselves: what's
 * happening, the evidence for it, and what to do next. Still "metrics", not
 * presentation — a narrative derived purely from numbers already computed
 * by the aggregation layer.
 */
export function buildInsight(result: AggregationResult, config: WorkflowConfig): DecisionInsight {
  const noun = config.itemNounPlural;
  const bottleneck = result.stages.find((s) => s.stageId === result.bottleneckStageId);

  if (!bottleneck || bottleneck.stuckCount === 0) {
    return {
      eyebrow: 'All clear',
      headline: 'No stage is significantly behind right now.',
      evidence: `Every stage is moving within its typical pace for ${noun}.`,
      action: 'No action needed this period.',
    };
  }

  const worsening = bottleneck.waitTrendPct !== null && bottleneck.waitTrendPct > 5;

  if (worsening) {
    return {
      eyebrow: 'Needs attention',
      headline: `${bottleneck.stageName} is currently slowing down the ${config.itemNounSingular} journey.`,
      evidence: `${capitalize(noun)} are taking ${formatPct(
        bottleneck.waitTrendPct as number,
      )} longer than last period to get through this stage.`,
      action: 'Focus here first.',
    };
  }

  const conversionPct =
    bottleneck.conversionRate !== null ? formatPct(bottleneck.conversionRate * 100) : 'a low rate';

  return {
    eyebrow: 'Needs attention',
    headline: `${bottleneck.stageName} is currently slowing down the ${config.itemNounSingular} journey.`,
    evidence: `${bottleneck.stuckCount} ${
      bottleneck.stuckCount === 1 ? config.itemNounSingular : noun
    } ${bottleneck.stuckCount === 1 ? 'has' : 'have'} been waiting here longer than typical, and only ${conversionPct} move on to the next stage.`,
    action: 'Focus here first.',
  };
}
