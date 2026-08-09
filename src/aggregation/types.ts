export interface StageAggregate {
  stageId: string;
  stageName: string;
  order: number;
  /** Items currently sitting in this stage right now. */
  itemCount: number;
  /** Share of items entering this stage that went on to the next one. Null for the terminal stage. */
  conversionRate: number | null;
  avgDurationDays: number | null;
  medianDurationDays: number | null;
  /** medianDurationDays * config.stuckMultiplier. Null if no historical data yet. */
  stuckThresholdDays: number | null;
  /** Items currently in this stage waiting longer than stuckThresholdDays. */
  stuckCount: number;
  /** % change in average wait time for this stage vs. the previous period. Null if not computable. */
  waitTrendPct: number | null;
  isBottleneck: boolean;
}

export interface StuckItem {
  id: string;
  stageId: string;
  stageName: string;
  daysWaiting: number;
  blockedReason: string | null;
}

export type KpiId = 'activeWork' | 'throughput' | 'avgCycleTime' | 'stuckPct';

export interface KpiRaw {
  id: KpiId;
  current: number;
  previous: number;
}

export interface AggregationResult {
  stages: StageAggregate[];
  kpis: KpiRaw[];
  stuckItems: StuckItem[];
  blockedReasonBreakdown: { reason: string; count: number }[];
  bottleneckStageId: string | null;
  period: {
    lengthDays: number;
    currentStart: Date;
    currentEnd: Date;
    previousStart: Date;
    previousEnd: Date;
  };
}
