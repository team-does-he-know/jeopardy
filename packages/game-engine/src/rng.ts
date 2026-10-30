/**
 * Small seeded PRNG (mulberry32). Use it to make games reproducible:
 *   new JeopardyEngine(data, players, { rng: createRng(42) })
 */
export function createRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Random integer in [0, max). */
export function randInt(rng: () => number, max: number): number {
  return Math.floor(rng() * max);
}
