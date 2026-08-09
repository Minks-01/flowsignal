/**
 * Small seeded PRNG (mulberry32) plus a few sampling helpers.
 *
 * Using a seed keeps the synthetic dataset stable across reloads instead of
 * reshuffling the story (bottleneck, drop-off, trend) on every render.
 */
export function createRng(seed: number) {
  let a = seed >>> 0;

  /** Uniform float in [0, 1). */
  function next(): number {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  /** Uniform float in [min, max). */
  function uniform(min: number, max: number): number {
    return min + next() * (max - min);
  }

  /** True with probability p. */
  function chance(p: number): boolean {
    return next() < p;
  }

  /** Positive, right-skewed duration sample (mean roughly `meanDays`). */
  function lognormal(meanDays: number, sigma = 0.6): number {
    const mu = Math.log(meanDays) - (sigma * sigma) / 2;
    const u1 = Math.max(next(), 1e-9);
    const u2 = next();
    const z = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
    return Math.exp(mu + sigma * z);
  }

  /** Pick one element from a list, uniformly. */
  function pick<T>(items: readonly T[]): T {
    return items[Math.floor(next() * items.length)];
  }

  return { next, uniform, chance, lognormal, pick };
}

export type Rng = ReturnType<typeof createRng>;
