export type ChangeDirection = 'up' | 'down' | 'flat';

export interface KpiView {
  id: string;
  label: string;
  /** One-line, plain-language explanation of what this number means. */
  description: string;
  value: string;
  changeLabel: string;
  changeDirection: ChangeDirection;
  /** true = change is favorable, false = unfavorable, null = neutral/no judgement. */
  isGoodChange: boolean | null;
}

export interface StageView {
  id: string;
  name: string;
  /** One-line, plain-language explanation of what happens at this stage. */
  description: string;
  itemCount: number;
  /**
   * e.g. "76%". Null for the terminal stage — conversion means "moved to the
   * next stage", which doesn't exist for the workflow's outcome stage.
   */
  conversionValueLabel: string | null;
  /** e.g. "Paid plan" — the stage items convert into. Null alongside conversionValueLabel. */
  conversionDestination: string | null;
  /**
   * Median time in the stage — the mean would be distorted by long-stuck
   * items. Null for the terminal stage: items don't "exit" it, so there's
   * no duration to measure.
   */
  typicalDurationLabel: string | null;
  isBottleneck: boolean;
  stuckCount: number;
}

export interface StuckItemView {
  id: string;
  stageName: string;
  daysWaitingLabel: string;
  blockedReason: string;
}

/** The decision panel's headline insight, broken into scannable parts. */
export interface DecisionInsight {
  /** Short status label, e.g. "Needs attention" or "All clear". */
  eyebrow: string;
  /** What's happening, in plain language. */
  headline: string;
  /** The evidence backing the headline. */
  evidence: string;
  /** What to do about it. */
  action: string;
}

export interface DecisionView {
  insight: DecisionInsight;
  bottleneckStageName: string | null;
  stuckItems: StuckItemView[];
  blockedReasonBreakdown: { reason: string; count: number; pct: number }[];
}

export interface DashboardMetrics {
  workflowTitle: string;
  workflowDescription: string;
  /** The raw configured period length in days — drives which reporting-period option is active, so the control can never disagree with periodLabel below. */
  periodLengthDays: number;
  periodLabel: string;
  /** e.g. "4 stages · 10-week sample · 353 customers" — computed from the live config/dataset, never hardcoded. */
  sampleSummary: string;
  itemNounSingular: string;
  itemNounPlural: string;
  kpis: KpiView[];
  stages: StageView[];
  decision: DecisionView;
}
