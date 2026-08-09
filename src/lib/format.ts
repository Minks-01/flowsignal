/** Pure, domain-agnostic string formatting. No business logic lives here. */

export function formatInt(n: number): string {
  return Math.round(n).toLocaleString('en-US');
}

export function formatDays(n: number): string {
  const rounded = Math.round(n * 10) / 10;
  const label = rounded.toFixed(1);
  return `${label} ${rounded === 1 ? 'day' : 'days'}`;
}

export function formatPct(n: number, digits = 0): string {
  return `${n.toFixed(digits)}%`;
}

export function formatSignedPct(n: number, digits = 0): string {
  const sign = n > 0 ? '+' : n < 0 ? '−' : '±';
  return `${sign}${Math.abs(n).toFixed(digits)}%`;
}

export function formatDateShort(d: Date): string {
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}
