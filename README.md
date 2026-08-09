# FlowSignal

FlowSignal is a workflow health dashboard. It answers one question for any
multi-step process: **what is moving, what is stuck, and where should the
team focus next?**

It is built as a reusable, configuration-driven skeleton rather than a
dashboard for one specific business. The example shipped in this repository
is a fictional SaaS **Customer Onboarding** workflow with synthetic data, but
the dashboard code contains no SaaS-specific logic — only the configuration
and dataset are domain-specific.

## The Customer Onboarding example

The shipped example tracks a 4-stage funnel:

```
Account created → Account activated → First project created → Paid plan
```

The synthetic dataset (10 weeks, ~360 customers) is generated with a
deliberate story: one stage is a genuine bottleneck, with lower conversion
and a duration that worsens over the most recent weeks. The other stages stay
healthy, so the signal is readable rather than noisy.

## Main metrics

- **Active work** — items currently moving through the workflow
- **Throughput** — items that completed the workflow during the selected period
- **Average cycle time** — average time from the first stage to the last
- **Waiting too long** — items currently waiting more than a configured
  multiple of the typical time for their stage

Each metric includes a comparison against the previous period. Per stage, the
dashboard also shows item count, conversion into the next stage, and typical
(median) duration, with the current bottleneck stage flagged explicitly.

## Architecture

```
config → dataset → aggregation → metrics → UI
```

- **config** — describes a workflow: title, stages, stuck-detection threshold,
  reporting period length, blocked-reason list, and item terminology.
- **dataset** — generates synthetic workflow items from a config.
- **aggregation** — the only layer with business logic: computes KPIs, stage
  conversion, aging, stuck detection, and a weighted bottleneck score.
- **metrics** — turns aggregation output into a display-ready view model.
- **UI** — renders the view model only. No component calculates a metric.

## Configuration-driven / reusability approach

Every domain-specific value (workflow title, stage names, item terminology,
reporting period, blocked reasons) comes from a `WorkflowConfig` object, not
from application code. This was tested directly, not just designed for:
swapping the entire Customer Onboarding config for a different domain
(university admissions) required editing two import lines in one file, with
zero changes to aggregation, metrics, components, or CSS. A second experiment
confirmed the same holds when the number of stages changes.

This has been verified for linear, single-outcome workflows only — it is not
a claim that the architecture handles branching or multi-outcome processes.
Full method and results: [`docs/reusability-proof.md`](docs/reusability-proof.md).

## Synthetic data

All data is generated, not real. Generation is seeded and deterministic, so
the same story (bottleneck, drop-off, worsening trend) appears on every run
rather than reshuffling randomly.

## Accessibility

The dashboard uses semantic HTML (landmark regions, heading hierarchy, a real
`<table>` for the stuck-items list, labeled form controls), keeps a skip
link, and avoids colour-only signaling — the bottleneck and KPI trend
direction are both stated in text, not just colour or icon. Verified with a
contrast-ratio check, keyboard navigation, and inspection of the real browser
accessibility tree.

## Running locally

Requirements: Node.js and npm.

```bash
npm install
npm run dev
```

Other commands:

```bash
npm run build     # type-check and produce a production build
npm run lint      # run oxlint
npm run preview   # preview the production build locally
```

## Documentation

- [`docs/project-brief.md`](docs/project-brief.md) — original project goal and scope
- [`docs/architecture.md`](docs/architecture.md) — full architecture and layer responsibilities
- [`docs/metric-dictionary.md`](docs/metric-dictionary.md) — definition of every metric shown in the UI
- [`docs/reusability-proof.md`](docs/reusability-proof.md) — the reusability and accessibility experiments, with results and stated limitations
- [`docs/screenshots/`](docs/screenshots/) — dashboard screenshots and experiment evidence
