import type { CSSProperties } from 'react';
import type { StageView } from '../metrics/types';
import { AlertTriangleIcon, CheckCircleIcon } from './icons';

interface WorkflowStagesProps {
  stages: StageView[];
  itemNounPlural: string;
}

// Decorative only — a colour cycle keyed to a stage's POSITION in the array,
// not its name, id, or meaning. It exists purely to make a multi-stage
// process easier to scan left-to-right; it carries no business/status
// information, and reusing tokens like --good here does not mean "this
// stage is good" (that token also happens to colour favourable KPI changes
// elsewhere — the reuse is coincidental palette-sharing, not a signal).
// Because it's positional, it works unchanged for any config: a 3-stage or
// an 8-stage workflow both cycle through the same four colours with zero
// code changes and zero per-domain configuration.
//
// The ONE colour in this component that IS semantic is the bottleneck
// override below (var(--warning)), which replaces the positional colour
// regardless of where the bottleneck falls in the sequence.
const STAGE_ACCENT_VARS: Array<{ main: string; soft: string }> = [
  { main: '--accent', soft: '--accent-soft' },
  { main: '--good', soft: '--good-soft' },
  { main: '--teal', soft: '--teal-soft' },
  { main: '--purple', soft: '--purple-soft' },
];

export function WorkflowStages({ stages, itemNounPlural }: WorkflowStagesProps) {
  return (
    <>
      {/* Shows the whole process at a glance before the detailed cards below. */}
      <p className="stage-flow-summary">
        {stages.map((stage, index) => (
          <span key={stage.id} className="stage-flow-summary__item">
            {index > 0 && <span className="stage-flow-summary__arrow">→</span>}
            {stage.name}
          </span>
        ))}
      </p>

      <p className="section__legend">
        <strong>Conversion</strong> is the share of {itemNounPlural} who moved to the next stage.{' '}
        <strong>Typical time</strong> is how long that usually takes.{' '}
        <strong>Bottleneck</strong> marks the stage currently slowing everything down.
      </p>
      <ol className="stage-row" role="list">
        {stages.map((stage, index) => {
          const isLastStage = index === stages.length - 1;
          const rotation = STAGE_ACCENT_VARS[index % STAGE_ACCENT_VARS.length];
          const style = {
            '--stage-accent': stage.isBottleneck ? 'var(--warning)' : `var(${rotation.main})`,
            '--stage-accent-soft': stage.isBottleneck ? 'var(--warning-soft)' : `var(${rotation.soft})`,
          } as CSSProperties;

          return (
            <li
              key={stage.id}
              className={`stage-card${stage.isBottleneck ? ' stage-card--bottleneck' : ''}`}
              style={style}
            >
              <div className="stage-card__top">
                <div className="stage-card__name-row">
                  {isLastStage ? (
                    <CheckCircleIcon className="stage-card__step-icon stage-card__step-icon--done" />
                  ) : (
                    <span className="stage-card__step-icon stage-card__step-number" aria-hidden="true">
                      {index + 1}
                    </span>
                  )}
                  <h3 className="stage-card__name">{stage.name}</h3>
                </div>
                {stage.isBottleneck && (
                  <span className="badge badge--warning">
                    <AlertTriangleIcon className="badge__icon" />
                    Bottleneck
                  </span>
                )}
              </div>

              <p className="stage-card__description">{stage.description}</p>

              <p className="stage-card__count">{stage.itemCount}</p>
              {/* The terminal stage is a cumulative outcome, not current WIP —
                  it must not read as "right now" like the in-flight stages do. */}
              <p className="stage-card__count-label">
                {isLastStage ? `${itemNounPlural} to date` : `${itemNounPlural} here now`}
              </p>

              {/* Conversion and typical time both require a "next stage" to
                  measure against — neither applies to the terminal stage, so
                  the whole stats block is omitted there rather than showing
                  empty placeholders. */}
              {!isLastStage && (
                <dl className="stage-card__stats">
                  <div className="stage-card__stat">
                    <dt>Conversion</dt>
                    <dd>
                      <span className="stage-card__stat-value">{stage.conversionValueLabel}</span>
                      <span className="stage-card__stat-destination">→ {stage.conversionDestination}</span>
                    </dd>
                  </div>
                  <div className="stage-card__stat">
                    <dt>Typical time</dt>
                    <dd>{stage.typicalDurationLabel}</dd>
                  </div>
                </dl>
              )}

              {stage.stuckCount > 0 && (
                <p className="stage-card__stuck">{stage.stuckCount} waiting longer than typical</p>
              )}
            </li>
          );
        })}
      </ol>
    </>
  );
}
