import type { KpiView } from '../metrics/types';
import { ClockIcon, CheckCircleIcon, HourglassIcon, UsersIcon } from './icons';

interface KpiRowProps {
  kpis: KpiView[];
}

const ARROWS: Record<KpiView['changeDirection'], string> = {
  up: '▲',
  down: '▼',
  flat: '•',
};

const ICONS: Record<string, (props: { className?: string }) => React.JSX.Element> = {
  activeWork: UsersIcon,
  throughput: CheckCircleIcon,
  avgCycleTime: ClockIcon,
  stuckPct: HourglassIcon,
};

// These four ids are generic metric types defined by the aggregation engine
// (every domain gets the same four KPIs) — not SaaS-specific, so mapping a
// colour to each here doesn't hardcode any workflow's terminology.
const ICON_TONE: Record<string, string> = {
  activeWork: 'kpi-card__icon--accent',
  throughput: 'kpi-card__icon--good',
  avgCycleTime: 'kpi-card__icon--purple',
  stuckPct: 'kpi-card__icon--warning',
};

export function KpiRow({ kpis }: KpiRowProps) {
  return (
    <ul className="kpi-row" role="list">
      {kpis.map((kpi) => {
        const tone = kpi.isGoodChange === null ? 'neutral' : kpi.isGoodChange ? 'good' : 'bad';
        const Icon = ICONS[kpi.id];
        return (
          <li key={kpi.id} className="kpi-card">
            <div className="kpi-card__heading">
              {Icon && <Icon className={`kpi-card__icon ${ICON_TONE[kpi.id] ?? ''}`} />}
              <p className="kpi-card__label">{kpi.label}</p>
            </div>
            <p className="kpi-card__description">{kpi.description}</p>
            <p className={`kpi-card__value${kpi.id === 'activeWork' ? ' kpi-card__value--primary' : ''}`}>
              {kpi.value}
            </p>
            <p className={`kpi-card__change kpi-card__change--${tone}`}>
              <span aria-hidden="true" className="kpi-card__arrow">
                {ARROWS[kpi.changeDirection]}
              </span>
              {kpi.changeLabel}
            </p>
          </li>
        );
      })}
    </ul>
  );
}
