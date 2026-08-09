import type { WorkflowConfig } from '../../config/types';

/**
 * PROOF-OF-REUSABILITY ARTIFACT — not wired into the shipped app.
 *
 * University admissions workflow: Application submitted → Documents
 * verified → Screening → Interview completed → Offer received. Exists
 * solely to demonstrate that the FlowSignal architecture (config → dataset
 * → aggregation → metrics → UI) works for a domain with no relationship to
 * SaaS customer onboarding, using only this file plus its matching dataset
 * generator (src/examples/university-admissions/generateUniversityAdmissionsDataset.ts) — zero
 * changes to aggregation, metrics, or UI components.
 *
 * The "Screening" stage (5th stage, added for the dynamic-stage-count
 * experiment — see docs/reusability-proof.md §9) exists purely to make this
 * config a different stage count from the 4-stage Customer Onboarding
 * config it's compared against; it carries no special handling anywhere.
 */
export const universityAdmissionsConfig: WorkflowConfig = {
  id: 'university-admissions',
  title: 'University Admissions',
  description: 'From submitting an application to receiving an admission offer',
  itemNounSingular: 'applicant',
  itemNounPlural: 'applicants',
  stages: [
    {
      id: 'submitted',
      name: 'Application submitted',
      description: 'Applicant submits their application.',
      order: 0,
    },
    {
      id: 'docs_verified',
      name: 'Documents verified',
      description: "Applicant's required documents are checked.",
      order: 1,
    },
    {
      id: 'screening',
      name: 'Screening',
      description: 'Application passes an initial admissions committee review.',
      order: 2,
    },
    {
      id: 'interview',
      name: 'Interview completed',
      description: 'Applicant completes their admissions interview.',
      order: 3,
    },
    {
      id: 'offer',
      name: 'Offer received',
      description: 'Applicant receives an admission offer.',
      order: 4,
    },
  ],
  stuckMultiplier: 2,
  // Deliberately different from onboarding's 7 — proves periodLengthDays is
  // genuinely read from config everywhere it's displayed, not assumed to be
  // a week. See docs/reusability-proof.md for the domain-swap experiment
  // that used this value to catch a hardcoded reporting-period bug.
  periodLengthDays: 14,
  blockedReasons: [
    'Awaiting applicant response',
    'Missing required documents',
    'Interview scheduling delay',
    'Reference letter pending',
    'Academic record under review',
    'Program capacity reached',
  ],
};
