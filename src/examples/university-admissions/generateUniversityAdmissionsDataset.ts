import type { WorkflowConfig } from '../../config/types';
import { createRng, type Rng } from '../../dataset/rng';
import type { Dataset, StageVisit, WorkflowItem } from '../../dataset/types';

/**
 * PROOF-OF-REUSABILITY ARTIFACT — not wired into the shipped app.
 *
 * Matching synthetic data generator for
 * src/examples/university-admissions/universityAdmissions.config.ts.
 * Structurally identical to generateOnboardingDataset.ts (same
 * seeded RNG, same weekly-cohort/lognormal-duration approach, same
 * "pre-bottleneck stages convert near-100%, one deliberate bottleneck
 * carries the drop-off and a worsening recent trend" story shape) — only
 * the stage ids and transition parameters differ. That the same generation
 * *approach* ports over unchanged is itself part of the reusability proof.
 *
 * "screening" (5th stage, dynamic-stage-count experiment — see
 * docs/reusability-proof.md §9) is parameterized exactly like the other
 * near-100%-conversion stages below; adding it required no change to
 * simulateItem's loop, which already walks an arbitrary-length stageIds
 * array.
 */

const MS_PER_DAY = 86_400_000;
const TOTAL_WEEKS = 10;
const SEED = 20260916;

const TRANSITION_PARAMS: Record<
  string,
  { conversion: number; sigma: number; durationMean: (weeksAgo: number) => number }
> = {
  // Submitting → having documents checked: near-universal, quick.
  submitted: { conversion: 1, sigma: 0.4, durationMean: () => 3 },
  // Documents verified → screening: near-universal too. Any non-trivial
  // permanent-failure rate here would, over a 10-week window, accumulate
  // into a second "stuck" pile that dilutes the one deliberate bottleneck
  // below — the same effect discovered and fixed in the onboarding dataset.
  docs_verified: { conversion: 0.99, sigma: 0.45, durationMean: () => 5 },
  // Screening → interview: same near-100%-conversion, quick-turnaround
  // shape as docs_verified, so the bottleneck stays singular and at
  // "interview" as intended.
  screening: { conversion: 0.98, sigma: 0.4, durationMean: () => 3 },
  // Interview → offer: deliberately the bottleneck. Admissions committees
  // are selective (lower conversion) and review backlogs worsen sharply in
  // the ~2 weeks closest to "now" (worsening trend), same shape as the
  // onboarding example's bottleneck.
  interview: {
    conversion: 0.58,
    sigma: 0.45,
    durationMean: (weeksAgo) => {
      const base = 7;
      if (weeksAgo >= 2) return base;
      const recentFactor = 1 + ((2 - weeksAgo) / 2) * 1.8;
      return base * recentFactor;
    },
  },
};

function simulateItem(
  id: string,
  enteredAtStart: Date,
  stageIds: string[],
  finalStageId: string,
  rng: Rng,
  now: Date,
  blockedReasons: readonly string[],
): WorkflowItem {
  const history: StageVisit[] = [];
  let enteredAt = enteredAtStart;

  for (let i = 0; i < stageIds.length; i++) {
    const stageId = stageIds[i];
    const isLast = stageId === finalStageId;

    if (isLast) {
      history.push({ stageId, enteredAt, exitedAt: null });
      break;
    }

    const params = TRANSITION_PARAMS[stageId];
    const weeksAgo = (now.getTime() - enteredAt.getTime()) / (7 * MS_PER_DAY);
    const meanDuration = params.durationMean(weeksAgo);
    const durationDays = rng.lognormal(meanDuration, params.sigma);
    const exitCandidate = new Date(enteredAt.getTime() + durationDays * MS_PER_DAY);

    if (exitCandidate > now) {
      history.push({ stageId, enteredAt, exitedAt: null });
      break;
    }

    if (!rng.chance(params.conversion)) {
      history.push({ stageId, enteredAt, exitedAt: null });
      break;
    }

    history.push({ stageId, enteredAt, exitedAt: exitCandidate });
    enteredAt = exitCandidate;
  }

  const last = history[history.length - 1];
  const currentStageId = last.stageId;
  const isComplete = currentStageId === finalStageId;

  return {
    id,
    history,
    currentStageId,
    isComplete,
    blockedReason: isComplete ? null : rng.pick(blockedReasons),
  };
}

export function generateUniversityAdmissionsDataset(config: WorkflowConfig, now = new Date()): Dataset {
  const rng = createRng(SEED);
  const stageIds = [...config.stages].sort((a, b) => a.order - b.order).map((s) => s.id);
  const finalStageId = stageIds[stageIds.length - 1];
  const windowStart = new Date(now.getTime() - TOTAL_WEEKS * 7 * MS_PER_DAY);

  const items: WorkflowItem[] = [];
  let counter = 1;

  for (let week = 0; week < TOTAL_WEEKS; week++) {
    const baseVolume = 30 + week * 1.3;
    const volume = Math.max(0, Math.round(baseVolume + rng.uniform(-4, 4)));

    for (let i = 0; i < volume; i++) {
      const dayOffset = week * 7 + rng.uniform(0, 7);
      const enteredAtStart = new Date(windowStart.getTime() + dayOffset * MS_PER_DAY);
      if (enteredAtStart > now) continue;

      const id = `A-${1000 + counter}`;
      counter++;
      items.push(
        simulateItem(id, enteredAtStart, stageIds, finalStageId, rng, now, config.blockedReasons),
      );
    }
  }

  return { items, now };
}
