import type { WorkflowConfig } from '../config/types';
import { createRng, type Rng } from './rng';
import type { Dataset, StageVisit, WorkflowItem } from './types';

const MS_PER_DAY = 86_400_000;
const TOTAL_WEEKS = 10;
const SEED = 20260809;

/**
 * Generation parameters for how long an item sits in a stage before moving
 * on, and the odds it moves on at all, keyed by the stage it's leaving.
 *
 * "first_value" is deliberately the bottleneck: lower conversion (higher
 * drop-off) and a duration that worsens sharply in the most recent ~2 weeks,
 * on top of an already-elevated baseline. Everything else stays healthy so
 * the story stays readable in the dashboard rather than noisy.
 */
const TRANSITION_PARAMS: Record<
  string,
  { conversion: number; sigma: number; durationMean: (weeksAgo: number) => number }
> = {
  // Pre-bottleneck stages always eventually convert — only their transit
  // time varies. Any non-zero permanent failure rate here would pile up
  // over ten weeks into decades-old "stuck" outliers that swamp the one
  // real bottleneck below, so drop-off is concentrated at first_value only.
  signup: { conversion: 1, sigma: 0.45, durationMean: () => 1.1 },
  activated: { conversion: 1, sigma: 0.45, durationMean: () => 2.3 },
  first_value: {
    conversion: 0.88,
    sigma: 0.42,
    durationMean: (weeksAgo) => {
      const base = 4.2;
      if (weeksAgo >= 2) return base;
      const recentFactor = 1 + ((2 - weeksAgo) / 2) * 2;
      return base * recentFactor;
    },
  },
};

function simulateItem(
  id: string,
  signupAt: Date,
  stageIds: string[],
  finalStageId: string,
  rng: Rng,
  now: Date,
  blockedReasons: readonly string[],
): WorkflowItem {
  const history: StageVisit[] = [];
  let enteredAt = signupAt;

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
      // Hasn't had time to leave this stage yet as of "now".
      history.push({ stageId, enteredAt, exitedAt: null });
      break;
    }

    if (!rng.chance(params.conversion)) {
      // Failed to convert — sits here indefinitely (stuck / effectively dropped).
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

export function generateOnboardingDataset(config: WorkflowConfig, now = new Date()): Dataset {
  const rng = createRng(SEED);
  const stageIds = [...config.stages].sort((a, b) => a.order - b.order).map((s) => s.id);
  const finalStageId = stageIds[stageIds.length - 1];
  const windowStart = new Date(now.getTime() - TOTAL_WEEKS * 7 * MS_PER_DAY);

  const items: WorkflowItem[] = [];
  let counter = 1;

  for (let week = 0; week < TOTAL_WEEKS; week++) {
    // Mild upward trend in signup volume, representing a growing business.
    const baseVolume = 30 + week * 1.3;
    const volume = Math.max(0, Math.round(baseVolume + rng.uniform(-4, 4)));

    for (let i = 0; i < volume; i++) {
      const dayOffset = week * 7 + rng.uniform(0, 7);
      const signupAt = new Date(windowStart.getTime() + dayOffset * MS_PER_DAY);
      if (signupAt > now) continue;

      const id = `W-${1000 + counter}`;
      counter++;
      items.push(simulateItem(id, signupAt, stageIds, finalStageId, rng, now, config.blockedReasons));
    }
  }

  return { items, now };
}
