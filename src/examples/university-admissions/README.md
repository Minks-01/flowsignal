# University Admissions — reusability proof example

This is a supplementary example, not the default FlowSignal workflow.

It exists to demonstrate that the config → dataset → aggregation → metrics →
UI architecture works for a domain unrelated to the shipped Customer
Onboarding example, using only a different `WorkflowConfig` and a matching
dataset generator — no changes to aggregation, metrics, or UI components.

`App.tsx` does not import anything from this folder. The shipped dashboard
always runs on `src/config/onboarding.config.ts` and
`src/dataset/generateOnboardingDataset.ts`.

Full method and results: [`docs/reusability-proof.md`](../../../docs/reusability-proof.md).
