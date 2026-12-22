export type RngFn = () => number;

/**
 * Deterministic Mulberry32 PRNG for reproducible tests and seeded runs.
 */
export function createSeededRng(seed: number): RngFn {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function rangeInt(min: number, max: number, rng: RngFn = Math.random): number {
  const lo = Math.ceil(Math.min(min, max));
  const hi = Math.floor(Math.max(min, max));
  return lo + Math.floor(rng() * (hi - lo + 1));
}

export function rangeFloat(min: number, max: number, rng: RngFn = Math.random): number {
  return min + rng() * (max - min);
}

export function chance(probability: number, rng: RngFn = Math.random): boolean {
  if (probability <= 0) return false;
  if (probability >= 1) return true;
  return rng() < probability;
}

export function pick<T>(items: readonly T[], rng: RngFn = Math.random): T {
  if (items.length === 0) {
    throw new Error('Cannot pick from an empty array');
  }
  return items[Math.floor(rng() * items.length) % items.length];
}

export function pickMany<T>(
  items: readonly T[],
  count: number,
  rng: RngFn = Math.random,
): T[] {
  const copy = [...items];
  const out: T[] = [];
  const limit = Math.min(count, copy.length);
  for (let i = 0; i < limit; i += 1) {
    const idx = Math.floor(rng() * copy.length) % copy.length;
    out.push(copy.splice(idx, 1)[0]);
  }
  return out;
}

export function shuffle<T>(items: readonly T[], rng: RngFn = Math.random): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function weightedPick<T>(
  items: readonly T[],
  getWeight: (item: T) => number,
  rng: RngFn = Math.random,
): T | null {
  if (items.length === 0) return null;
  let total = 0;
  const weights: number[] = items.map((item) => {
    const w = Math.max(0, getWeight(item));
    total += w;
    return w;
  });
  if (total <= 0) return null;
  let roll = rng() * total;
  for (let i = 0; i < items.length; i += 1) {
    roll -= weights[i];
    if (roll <= 0) return items[i];
  }
  return items[items.length - 1];
}

export function clamp(value: number, min: number, max: number): number {
  if (Number.isNaN(value)) return min;
  return Math.max(min, Math.min(max, value));
}

let uidCounter = 0;

export function uid(prefix = 'tm', rng: RngFn = Math.random): string {
  uidCounter += 1;
  const rand = Math.floor(rng() * 0xffffff)
    .toString(36)
    .padStart(5, '0');
  const timePart = Date.now().toString(36).slice(-4);
  return `${prefix}_${timePart}_${uidCounter.toString(36)}_${rand}`;
}
