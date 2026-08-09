import { useMemo } from 'react';
import { onboardingConfig } from './config/onboarding.config';
import { generateOnboardingDataset } from './dataset/generateOnboardingDataset';
import { buildDashboardMetrics } from './metrics/buildDashboardMetrics';
import { Header } from './components/Header';
import { KpiRow } from './components/KpiRow';
import { WorkflowStages } from './components/WorkflowStages';
import { DecisionPanel } from './components/DecisionPanel';
import { AlertTriangleIcon, BarChartIcon, RouteIcon } from './components/icons';
import './App.css';

// Fixed synthetic "today" so the dataset's story (bottleneck, drop-off,
// worsening trend) stays stable across reloads instead of reshuffling.
const NOW = new Date('2026-08-09T00:00:00Z');

function App() {
  const metrics = useMemo(() => {
    const dataset = generateOnboardingDataset(onboardingConfig, NOW);
    return buildDashboardMetrics(dataset, onboardingConfig);
  }, []);

  return (
    <div className="page">
      <a className="skip-link" href="#main">
        Skip to main content
      </a>
      <Header
        title={metrics.workflowTitle}
        description={metrics.workflowDescription}
        sampleSummary={metrics.sampleSummary}
        periodLengthDays={metrics.periodLengthDays}
        periodLabel={metrics.periodLabel}
      />
      <main id="main" className="page__main">
        <section aria-labelledby="kpi-heading" className="section section--metrics">
          <h2 id="kpi-heading" className="section__heading">
            <span className="section__icon-chip section__icon-chip--metrics">
              <BarChartIcon className="section__icon-chip-svg" />
            </span>
            Key metrics
          </h2>
          <KpiRow kpis={metrics.kpis} />
        </section>

        <section aria-labelledby="workflow-heading" className="section section--workflow">
          <h2 id="workflow-heading" className="section__heading">
            <span className="section__icon-chip section__icon-chip--workflow">
              <RouteIcon className="section__icon-chip-svg" />
            </span>
            Workflow
          </h2>
          <WorkflowStages stages={metrics.stages} itemNounPlural={metrics.itemNounPlural} />
        </section>

        <section aria-labelledby="decision-heading" className="section section--decision">
          <h2 id="decision-heading" className="section__heading">
            <span className="section__icon-chip section__icon-chip--decision">
              <AlertTriangleIcon className="section__icon-chip-svg" />
            </span>
            Decision panel
          </h2>
          <DecisionPanel
            decision={metrics.decision}
            itemNounSingular={metrics.itemNounSingular}
            itemNounPlural={metrics.itemNounPlural}
          />
        </section>
      </main>
    </div>
  );
}

export default App;
