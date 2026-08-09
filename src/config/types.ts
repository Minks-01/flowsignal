/**
 * Generic workflow configuration types.
 *
 * A "workflow" is any ordered sequence of stages that items move through
 * (onboarding, recruitment pipeline, support tickets, QA pipeline, ...).
 * Nothing below is specific to SaaS onboarding — swapping the config object
 * (see src/config/onboarding.config.ts) is enough to repoint the entire
 * dashboard at a different domain.
 */

export interface StageConfig {
  /** Stable identifier used as a key across dataset/aggregation/UI. */
  id: string;
  /** Human-readable stage name shown in the UI. Must stand on its own — no jargon. */
  name: string;
  /** One-line, plain-language explanation of what happens at this stage. */
  description: string;
  /** 0-based position in the workflow. Determines display and flow order. */
  order: number;
}

export interface WorkflowConfig {
  /** Workflow identifier, e.g. "saas-onboarding". */
  id: string;
  /** Title shown in the dashboard header. */
  title: string;
  /** One-line description of what this workflow tracks. */
  description: string;
  /** Ordered list of stages items move through, first to last. */
  stages: StageConfig[];
  /**
   * Multiplier applied to a stage's typical (median) duration to decide
   * whether an item currently sitting in that stage counts as "stuck".
   * e.g. 2 means "waiting more than 2x the typical time for this stage".
   */
  stuckMultiplier: number;
  /** Length of a reporting period in days, used for period-over-period comparison. */
  periodLengthDays: number;
  /** Possible reasons an in-flight item can be blocked, for this domain. */
  blockedReasons: string[];
  /** What one workflow item is called in this domain, e.g. "customer" / "candidate" / "order". */
  itemNounSingular: string;
  /** Plural form, e.g. "customers" / "candidates" / "orders". */
  itemNounPlural: string;
}
