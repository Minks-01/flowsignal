/**
 * One consistent, stroke-based icon set for the whole dashboard. Every icon
 * is decorative — always paired with visible text — so they're all
 * aria-hidden and never carry meaning on their own.
 */

interface IconProps {
  className?: string;
}

const commonProps = {
  viewBox: '0 0 20 20',
  fill: 'none' as const,
  stroke: 'currentColor',
  strokeWidth: 1.6,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  'aria-hidden': true,
  focusable: false,
};

export function UsersIcon({ className }: IconProps) {
  return (
    <svg className={className} {...commonProps}>
      <circle cx="7.2" cy="6.5" r="2.5" />
      <path d="M2.5 16c0-2.6 2.1-4.2 4.7-4.2s4.7 1.6 4.7 4.2" />
      <circle cx="14" cy="7" r="2" />
      <path d="M13 11.9c1.9.2 3.5 1.6 3.5 4.1" />
    </svg>
  );
}

export function CheckCircleIcon({ className }: IconProps) {
  return (
    <svg className={className} {...commonProps}>
      <circle cx="10" cy="10" r="7.3" />
      <path d="M6.8 10.2l2.1 2.1 4.3-4.6" />
    </svg>
  );
}

export function ClockIcon({ className }: IconProps) {
  return (
    <svg className={className} {...commonProps}>
      <circle cx="10" cy="10" r="7.3" />
      <path d="M10 5.8V10l3 2" />
    </svg>
  );
}

export function HourglassIcon({ className }: IconProps) {
  return (
    <svg className={className} {...commonProps}>
      <path d="M5.2 2.8h9.6M5.2 17.2h9.6" />
      <path d="M6 2.8v2.1c0 1.6 1.2 2.9 2.7 3.5.5.2.5.9 0 1.1-1.5.6-2.7 1.9-2.7 3.5v2.2M14 2.8v2.1c0 1.6-1.2 2.9-2.7 3.5-.5.2-.5.9 0 1.1 1.5.6 2.7 1.9 2.7 3.5v2.2" />
    </svg>
  );
}

export function RouteIcon({ className }: IconProps) {
  return (
    <svg className={className} {...commonProps}>
      <circle cx="4" cy="5" r="1.9" />
      <circle cx="16" cy="15" r="1.9" />
      <path d="M4 6.9v2.3c0 2 1.6 3.6 3.6 3.6h4.8c2 0 3.6 1.6 3.6 3.6v.1" />
    </svg>
  );
}

export function BarChartIcon({ className }: IconProps) {
  return (
    <svg className={className} {...commonProps}>
      <path d="M4.5 16v-5.5" />
      <path d="M10 16V4.5" />
      <path d="M15.5 16v-8" />
    </svg>
  );
}

export function CalendarIcon({ className }: IconProps) {
  return (
    <svg className={className} {...commonProps}>
      <rect x="3" y="4.2" width="14" height="12.8" rx="2" />
      <path d="M3 8h14" />
      <path d="M6.5 2.5v3M13.5 2.5v3" />
    </svg>
  );
}

export function AlertTriangleIcon({ className }: IconProps) {
  return (
    <svg className={className} {...commonProps}>
      <path d="M10 3.2l7.5 13H2.5L10 3.2Z" />
      <path d="M10 8.2v3.6" />
      <circle cx="10" cy="14.3" r="0.75" fill="currentColor" stroke="none" />
    </svg>
  );
}
