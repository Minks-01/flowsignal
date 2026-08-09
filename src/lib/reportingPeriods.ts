/**
 * Pure, domain-agnostic helpers for the reporting-period control. No
 * business logic — just how to present a set of day-count windows.
 */

export interface PeriodOption {
  days: number;
  label: string;
}

/**
 * The product's standard set of reporting windows. Generic across any
 * workflow (week / month / quarter / year), not tied to a SaaS or customer
 * concept — only one is ever "live" at a time, driven by whichever period
 * the active WorkflowConfig specifies.
 */
const STANDARD_PERIOD_DAYS = [7, 30, 90, 365];

function formatPeriodLabel(days: number): string {
  if (days === 365) return 'Last 12 months';
  return `Last ${days} day${days === 1 ? '' : 's'}`;
}

/**
 * Builds the reporting-period dropdown's option list for a given active
 * period. The active period is always included and always the one the UI
 * can select — if a workflow config specifies a period outside the
 * standard set (e.g. 14 days), it's merged in rather than silently
 * dropped, so the control can never disagree with the comparison text
 * next to it.
 */
export function buildPeriodOptions(activeDays: number): PeriodOption[] {
  const days = new Set(STANDARD_PERIOD_DAYS);
  days.add(activeDays);
  return [...days].sort((a, b) => a - b).map((d) => ({ days: d, label: formatPeriodLabel(d) }));
}
