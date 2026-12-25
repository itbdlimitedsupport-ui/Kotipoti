export type DrawAlgorithm = 'csprng' | 'seeded-prng';
export type DrawFormat = 'lotto-6-49' | 'quick-5-35' | 'raffle';

export interface DrawRecord {
  id: string;
  format: DrawFormat;
  formatLabel: string;
  algorithm: DrawAlgorithm;
  seed?: string;
  results: string[];
  bonus?: string;
  poolSize: number;
  timestampIso: string;
  commitmentHash: string;
  rejectionRetries: number;
}

export interface SampledRangeResult {
  values: number[];
  bonus?: number;
  rejectionRetries: number;
}

/**
 * Hashes an arbitrary string seed into a 32-bit unsigned integer (FNV-1a).
 */
export function hashSeedToUint32(seed: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/**
 * Deterministic Mulberry32 PRNG returning unsigned 32-bit integers.
 */
export function createMulberry32(seed: string | number): () => number {
  let state = typeof seed === 'string' ? hashSeedToUint32(seed) : seed >>> 0;
  if (state === 0) state = 0x9e3779b9;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return (t ^ (t >>> 14)) >>> 0;
  };
}

/**
 * Default CSPRNG source returning an unbiased uint32.
 */
export function nextCryptoUint32(): number {
  const buf = new Uint32Array(1);
  if (typeof globalThis.crypto !== 'undefined' && typeof globalThis.crypto.getRandomValues === 'function') {
    globalThis.crypto.getRandomValues(buf);
    return buf[0];
  }
  throw new Error('Web Crypto CSPRNG is unavailable in this environment.');
}

/**
 * Uniform integer in [0, maxExclusive) using rejection sampling to eliminate modulo bias.
 */
export function uniformInt(
  maxExclusive: number,
  nextUint32: () => number,
): { value: number; retries: number } {
  if (!Number.isInteger(maxExclusive) || maxExclusive <= 0) {
    throw new Error(`maxExclusive must be a positive integer, got ${maxExclusive}`);
  }
  const range = 0x100000000; // 2^32
  const limit = range - (range % maxExclusive);
  let retries = 0;
  for (;;) {
    const candidate = nextUint32() >>> 0;
    if (candidate < limit) {
      return { value: candidate % maxExclusive, retries };
    }
    retries += 1;
  }
}

/**
 * Fisher-Yates unbiased shuffle for drawing unique numbers or raffle winners.
 */
export function drawUniqueIndices(
  poolSize: number,
  count: number,
  nextUint32: () => number,
): { indices: number[]; retries: number } {
  if (!Number.isInteger(poolSize) || poolSize < 1) {
    throw new Error('Pool size must be at least 1.');
  }
  if (!Number.isInteger(count) || count < 1 || count > poolSize) {
    throw new Error('Draw count must be between 1 and pool size.');
  }
  const pool = Array.from({ length: poolSize }, (_, i) => i);
  let retries = 0;
  for (let i = 0; i < count; i++) {
    const span = poolSize - i;
    const sample = uniformInt(span, nextUint32);
    retries += sample.retries;
    const j = i + sample.value;
    const tmp = pool[i];
    pool[i] = pool[j];
    pool[j] = tmp;
  }
  return { indices: pool.slice(0, count), retries };
}

export function drawNumbersFromRange(params: {
  min: number;
  max: number;
  count: number;
  includeBonus?: boolean;
  algorithm: DrawAlgorithm;
  seed?: string;
  customNextUint32?: () => number;
}): SampledRangeResult {
  const { min, max, count, includeBonus = false, algorithm, seed, customNextUint32 } = params;
  const poolSize = max - min + 1;
  const totalPick = includeBonus ? count + 1 : count;
  if (totalPick > poolSize) {
    throw new Error('Requested draw count exceeds available pool size.');
  }

  const nextUint32 =
    customNextUint32 ??
    (algorithm === 'seeded-prng'
      ? createMulberry32((seed ?? '').trim() || 'touchline-demo-seed')
      : nextCryptoUint32);

  const { indices, retries } = drawUniqueIndices(poolSize, totalPick, nextUint32);
  const main = indices.slice(0, count).map((idx) => idx + min).sort((a, b) => a - b);
  const bonus = includeBonus ? indices[count] + min : undefined;
  return { values: main, bonus, rejectionRetries: retries };
}

export function parseParticipantList(raw: string): string[] {
  const seen = new Set<string>();
  const cleaned: string[] = [];
  for (const line of raw.split(/[\n,]+/)) {
    const trimmed = line.trim();
    if (trimmed.length > 0 && !seen.has(trimmed.toLowerCase())) {
      seen.add(trimmed.toLowerCase());
      cleaned.push(trimmed);
    }
  }
  return cleaned;
}

export function drawRaffleWinners(params: {
  participants: string[];
  winnerCount: number;
  algorithm: DrawAlgorithm;
  seed?: string;
  customNextUint32?: () => number;
}): { winners: string[]; rejectionRetries: number } {
  const { participants, winnerCount, algorithm, seed, customNextUint32 } = params;
  if (participants.length === 0) {
    throw new Error('Add at least one participant before running the draw.');
  }
  const safeCount = Math.min(Math.max(1, winnerCount), participants.length);
  const nextUint32 =
    customNextUint32 ??
    (algorithm === 'seeded-prng'
      ? createMulberry32((seed ?? '').trim() || 'touchline-raffle-seed')
      : nextCryptoUint32);

  const { indices, retries } = drawUniqueIndices(participants.length, safeCount, nextUint32);
  return {
    winners: indices.map((i) => participants[i]),
    rejectionRetries: retries,
  };
}

/**
 * Generates a SHA-256 hex digest using Web Crypto (with deterministic FNV fallback if subtle is unavailable).
 */
export async function computeCommitmentHash(payload: string): Promise<string> {
  if (typeof globalThis.crypto !== 'undefined' && globalThis.crypto.subtle) {
    const bytes = new TextEncoder().encode(payload);
    const digest = await globalThis.crypto.subtle.digest('SHA-256', bytes);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  // Fallback for non-secure test contexts without SubtleCrypto
  const a = hashSeedToUint32(payload).toString(16).padStart(8, '0');
  const b = hashSeedToUint32(`${payload}:salt`).toString(16).padStart(8, '0');
  return `${a}${b}`;
}

export interface UniformityBin {
  bucket: string;
  count: number;
  expected: number;
}

/**
 * Runs a quick uniformity test across buckets to visualize sampling distribution.
 */
export function runUniformitySimulation(
  samples: number,
  buckets: number,
  algorithm: DrawAlgorithm,
  seed?: string,
): { bins: UniformityBin[]; chiSquare: number; maxDeviationPct: number } {
  const nextUint32 =
    algorithm === 'seeded-prng'
      ? createMulberry32((seed ?? '').trim() || 'uniformity-seed')
      : nextCryptoUint32;

  const counts = new Array<number>(buckets).fill(0);
  for (let i = 0; i < samples; i++) {
    const { value } = uniformInt(buckets, nextUint32);
    counts[value] += 1;
  }

  const expected = samples / buckets;
  let chiSquare = 0;
  let maxDeviationPct = 0;

  const bins = counts.map((count, i) => {
    const diff = count - expected;
    chiSquare += (diff * diff) / expected;
    const devPct = Math.abs(diff / expected) * 100;
    if (devPct > maxDeviationPct) maxDeviationPct = devPct;
    return {
      bucket: String(i + 1),
      count,
      expected: Number(expected.toFixed(1)),
    };
  });

  return {
    bins,
    chiSquare: Number(chiSquare.toFixed(2)),
    maxDeviationPct: Number(maxDeviationPct.toFixed(1)),
  };
}
