import { CalendarIcon } from './icons';
import { buildPeriodOptions } from '../lib/reportingPeriods';

interface HeaderProps {
  title: string;
  description: string;
  sampleSummary: string;
  periodLengthDays: number;
  periodLabel: string;
}

export function Header({ title, description, sampleSummary, periodLengthDays, periodLabel }: HeaderProps) {
  const periodOptions = buildPeriodOptions(periodLengthDays);

  return (
    <header className="app-header">
      <div className="app-header__inner">
        <div className="app-header__identity">
          <h1 className="app-header__product">FlowSignal</h1>
          <p className="app-header__tagline">Workflow health at a glance</p>

          <div className="app-header__example">
            <span className="app-header__eyebrow">Sample workflow</span>
            <h2 className="app-header__title">{title}</h2>
            <p className="app-header__description">{description}</p>
            <p className="app-header__sample">{sampleSummary}</p>
          </div>
        </div>

        <div className="app-header__period">
          <label htmlFor="reporting-period" className="app-header__period-label">
            Reporting period
          </label>
          {/* Only the workflow's configured period is wired up for this MVP
              — the rest are visibly present but disabled, not implemented.
              Which option that is comes from periodLengthDays, so this
              control can never disagree with the comparison text below it.
              Native <option disabled> keeps this fully keyboard- and
              screen-reader-accessible with no extra ARIA needed. */}
          <div className="app-header__period-select-wrap">
            <CalendarIcon className="app-header__period-select-icon" />
            <select
              id="reporting-period"
              className="app-header__period-select"
              defaultValue={String(periodLengthDays)}
            >
              {periodOptions.map((option) => {
                const isActive = option.days === periodLengthDays;
                return (
                  <option key={option.days} value={option.days} disabled={!isActive}>
                    {isActive ? option.label : `${option.label} — Coming soon`}
                  </option>
                );
              })}
            </select>
          </div>
          <p className="app-header__period-comparison">{periodLabel}</p>
        </div>
      </div>
    </header>
  );
}
