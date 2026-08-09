import type { WorkflowConfig } from './types';

/**
 * SaaS onboarding workflow: Account created → Account activated →
 * First project created → Paid plan. Internal stage ids (e.g. "first_value")
 * stay stable for dataset/aggregation code even as the display name
 * changes — see docs/metric-dictionary.md for the approved labels and
 * wording.
 *
 * The 3rd stage ("first_value") is this domain's activation milestone —
 * that concept stays internal/configurable, but the user-facing name is
 * "First project created" so the reader never has to parse the term
 * "Activation", which read as near-duplicate of "Account activated" right
 * next to it in the sequence.
 *
 * This is the only domain-specific file the dashboard needs to change
 * in order to track a different workflow (recruitment, QA, education, ...).
 * See src/dataset/generateOnboardingDataset.ts for the matching synthetic
 * data generator.
 */
export const onboardingConfig: WorkflowConfig = {
  id: 'saas-onboarding',
  title: 'Customer Onboarding',
  description: 'From account creation to becoming a paying customer',
  itemNounSingular: 'customer',
  itemNounPlural: 'customers',
  stages: [
    { id: 'signup', name: 'Account created', description: 'Customer creates an account.', order: 0 },
    {
      id: 'activated',
      name: 'Account activated',
      description: 'Customer completes account setup.',
      order: 1,
    },
    {
      id: 'first_value',
      name: 'First project created',
      description: 'Customer creates their first project.',
      order: 2,
    },
    { id: 'paid', name: 'Paid plan', description: 'Customer starts a paid plan.', order: 3 },
  ],
  stuckMultiplier: 2,
  periodLengthDays: 7,
  // Plain, international English — no SaaS/product-team insider terms
  // ("champion", "stakeholder", "configuration", "engagement") that a
  // first-time, non-technical reader wouldn't recognize.
  blockedReasons: [
    'Awaiting customer response',
    'Technical integration issue',
    'Pricing / approval pending',
    'Missing data or setup',
    'Key contact left the company / Key decision-maker changed',
    'Low product usage',
  ],
};
