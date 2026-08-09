import type { DecisionView } from '../metrics/types';
import { AlertTriangleIcon, CheckCircleIcon } from './icons';

interface DecisionPanelProps {
  decision: DecisionView;
  itemNounSingular: string;
  itemNounPlural: string;
}

function capitalize(word: string): string {
  return word.charAt(0).toUpperCase() + word.slice(1);
}

export function DecisionPanel({ decision, itemNounSingular, itemNounPlural }: DecisionPanelProps) {
  const { insight, bottleneckStageName, stuckItems, blockedReasonBreakdown } = decision;
  const needsAttention = insight.eyebrow !== 'All clear';

  return (
    <div className="decision">
      <div className={`decision__insight${needsAttention ? '' : ' decision__insight--clear'}`} role="status">
        {needsAttention ? (
          <AlertTriangleIcon className="decision__insight-icon" />
        ) : (
          <CheckCircleIcon className="decision__insight-icon" />
        )}
        <div>
          <p className="decision__eyebrow">{insight.eyebrow}</p>
          <p className="decision__headline">{insight.headline}</p>
          <p className="decision__evidence">{insight.evidence}</p>
          <p className="decision__action">{insight.action}</p>
        </div>
      </div>

      <div className="decision__grid">
        <div className="decision__block">
          <h3 className="decision__block-heading">
            Oldest stuck items
            {bottleneckStageName ? <span className="decision__block-sub"> — {bottleneckStageName}</span> : null}
          </h3>
          <p className="decision__block-caption">{capitalize(itemNounPlural)} who have been waiting the longest</p>

          {stuckItems.length === 0 ? (
            <p className="decision__empty">
              No {itemNounPlural} are currently waiting longer than their typical wait.
            </p>
          ) : (
            <div className="table-scroll">
              <table className="stuck-table">
                <thead>
                  <tr>
                    <th scope="col">{capitalize(itemNounSingular)}</th>
                    <th scope="col">Stage</th>
                    <th scope="col">Waiting</th>
                    <th scope="col">Blocked reason</th>
                  </tr>
                </thead>
                <tbody>
                  {stuckItems.map((item) => (
                    <tr key={item.id}>
                      <td className="stuck-table__id">{item.id}</td>
                      <td>{item.stageName}</td>
                      <td className="stuck-table__days">{item.daysWaitingLabel}</td>
                      <td>{item.blockedReason}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="decision__block">
          <h3 className="decision__block-heading">Blocked reasons</h3>
          {/* These are recorded categories in the dataset, not an automatically
              inferred cause — phrasing must not imply causal analysis. */}
          <p className="decision__block-caption">Recorded reasons for current delays</p>
          {blockedReasonBreakdown.length === 0 ? (
            <p className="decision__empty">No blocked {itemNounPlural} to report.</p>
          ) : (
            <ul className="reason-list" role="list">
              {blockedReasonBreakdown.map((b) => (
                <li key={b.reason} className="reason-list__item">
                  <div className="reason-list__labels">
                    <span className="reason-list__name">{b.reason}</span>
                    <span className="reason-list__count">
                      {b.count} · {b.pct}%
                    </span>
                  </div>
                  <div className="reason-list__track" aria-hidden="true">
                    <div className="reason-list__fill" style={{ width: `${b.pct}%` }} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
