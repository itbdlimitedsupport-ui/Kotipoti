export interface WinRateSettingsLike {
  globalWinRate?: number;
  crashMaxMultiplier?: number;
  gameWinRatesJson?: string;
}

export const DEFAULT_GLOBAL_WIN_RATE = 50;
export const DEFAULT_CRASH_MAX_MULTIPLIER = 1000;
export const MIN_CRASH_MAX_MULTIPLIER = 10;
export const MAX_CRASH_MAX_MULTIPLIER = 10000;

export function clampWinRate(value: unknown, fallback = DEFAULT_GLOBAL_WIN_RATE): number {
  const num = Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.max(0, Math.min(100, Math.round(num)));
}

export function clampCrashMaxMultiplier(value: unknown, fallback = DEFAULT_CRASH_MAX_MULTIPLIER): number {
  const num = Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.max(MIN_CRASH_MAX_MULTIPLIER, Math.min(MAX_CRASH_MAX_MULTIPLIER, Math.round(num)));
}

export function parseGameWinRates(json?: string): Record<string, number> {
  if (!json || typeof json !== 'string') return {};
  try {
    const parsed = JSON.parse(json) as unknown;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    const out: Record<string, number> = {};
    for (const [key, val] of Object.entries(parsed as Record<string, unknown>)) {
      if (typeof key === 'string' && key.trim().length > 0 && key.length <= 60) {
        const num = Number(val);
        if (Number.isFinite(num)) {
          out[key] = clampWinRate(num);
        }
      }
    }
    return out;
  } catch {
    return {};
  }
}

export function serializeGameWinRates(map: Record<string, number>): string {
  const clean: Record<string, number> = {};
  for (const [k, v] of Object.entries(map)) {
    if (k.trim().length > 0 && Number.isFinite(Number(v))) {
      clean[k] = clampWinRate(v);
    }
  }
  const str = JSON.stringify(clean);
  return str.length <= 4000 ? str : '{}';
}

/**
 * Resolves the effective winning percentage (0..100) for a given gameId.
 * Falls back to `globalWinRate` when no per-game override is configured.
 */
export function resolveEffectiveWinRate(
  settings: WinRateSettingsLike | undefined,
  gameId: string,
): number {
  if (!settings) return DEFAULT_GLOBAL_WIN_RATE;
  const overrides = parseGameWinRates(settings.gameWinRatesJson);
  if (Object.prototype.hasOwnProperty.call(overrides, gameId)) {
    return clampWinRate(overrides[gameId], DEFAULT_GLOBAL_WIN_RATE);
  }
  return clampWinRate(settings.globalWinRate, DEFAULT_GLOBAL_WIN_RATE);
}

function defaultRng(): number {
  if (typeof globalThis.crypto !== 'undefined' && typeof globalThis.crypto.getRandomValues === 'function') {
    const arr = new Uint32Array(1);
    globalThis.crypto.getRandomValues(arr);
    return arr[0] / 0x100000000;
  }
  return Math.random();
}

/**
 * Returns true with exact probability `winRatePct / 100`.
 */
export function shouldPlayerWin(winRatePct: number, rng: () => number = defaultRng): boolean {
  const pct = clampWinRate(winRatePct);
  if (pct <= 0) return false;
  if (pct >= 100) return true;
  return rng() * 100 < pct;
}

/**
 * Universal rejection-sampling helper that keeps every game's visuals, reels, dice,
 * cards, and animations 100% genuine while respecting the admin-configured win rate.
 */
export function drawControlledOutcome<T>(params: {
  winRatePct: number;
  draw: () => T;
  isWin: (result: T) => boolean;
  maxAttempts?: number;
  rng?: () => number;
  fallbackWin?: () => T;
  fallbackLose?: () => T;
}): T {
  const rng = params.rng ?? defaultRng;
  const wantWin = shouldPlayerWin(params.winRatePct, rng);
  const attempts = Math.max(1, params.maxAttempts ?? 36);

  let last = params.draw();
  if (params.isWin(last) === wantWin) return last;

  for (let i = 1; i < attempts; i += 1) {
    last = params.draw();
    if (params.isWin(last) === wantWin) return last;
  }

  if (wantWin && params.fallbackWin) return params.fallbackWin();
  if (!wantWin && params.fallbackLose) return params.fallbackLose();
  return last;
}

/**
 * Generates a Crash / Aviator multiplier driven by Admin Win Rate % (0..100)
 * and Max Multiplier ceiling (10..10000, supporting 1000x+ mega flights).
 */
export function generateControlledCrashPoint(params: {
  winRatePct: number;
  maxMultiplier?: number;
  rng?: () => number;
}): number {
  const rng = params.rng ?? defaultRng;
  const rate = clampWinRate(params.winRatePct);
  const cap = clampCrashMaxMultiplier(params.maxMultiplier, DEFAULT_CRASH_MAX_MULTIPLIER);
  const u = Math.max(0.0001, Math.min(0.9999, rng()));
  const round2 = (n: number) => Math.max(1.01, Math.min(cap, Math.round(n * 100) / 100));

  // Very low win rate: crash quickly
  if (rate <= 0) {
    return round2(1.01 + u * 0.14);
  }
  if (rate <= 20) {
    if (u < 0.78) return round2(1.02 + rng() * 0.45);
    return round2(1.5 + rng() * Math.min(4, cap - 1.5));
  }

  // Decide whether this round is a boosted high-flight win round
  const isBoosted = shouldPlayerWin(rate, rng);

  if (!isBoosted) {
    // Natural losing/short flight
    const shortRaw = 1.02 + Math.pow(rng(), 1.8) * 1.15;
    return round2(shortRaw);
  }

  // High win rate (85% - 100%): strong exciting flights with real shots at 100x..1000x+
  if (rate >= 85) {
    const band = rng();
    if (band < 0.28) {
      // Mega rocket band (up to cap, e.g. 1000x+!)
      const megaFloor = Math.min(cap, Math.max(50, Math.round(cap * 0.12)));
      const t = Math.pow(rng(), 0.75);
      return round2(megaFloor + t * (cap - megaFloor));
    }
    if (band < 0.62) {
      // Huge band (10x - 120x capped)
      const hi = Math.min(cap, 120);
      return round2(10 + rng() * Math.max(1, hi - 10));
    }
    // Solid winning band (3x - 15x)
    const hi = Math.min(cap, 15);
    return round2(3 + rng() * Math.max(1, hi - 3));
  }

  // Balanced / Medium-high (21% - 84%): authentic tail distribution scaled by rate
  const tailRoll = rng();
  const megaChance = (rate / 100) * 0.16;
  const bigChance = megaChance + (rate / 100) * 0.28;

  if (tailRoll < megaChance) {
    const megaFloor = Math.min(cap, Math.max(25, Math.round(cap * 0.08)));
    return round2(megaFloor + Math.pow(rng(), 1.2) * (cap - megaFloor));
  }
  if (tailRoll < bigChance) {
    const hi = Math.min(cap, 45);
    return round2(4 + rng() * Math.max(1, hi - 4));
  }
  return round2(1.85 + Math.pow(rng(), 0.9) * Math.min(cap - 1.85, 8));
}

/**
 * Computes the per-tick multiplier increment for Crash flight animation so
 * regular rounds stay readable while 50x..1000x+ mega flights stay thrilling and fast.
 */
export function nextCrashMultiplierTick(current: number): number {
  let step: number;
  if (current < 2) {
    step = 0.02 + current * 0.015;
  } else if (current < 10) {
    step = 0.05 + current * 0.022;
  } else if (current < 50) {
    step = 0.25 + current * 0.038;
  } else if (current < 250) {
    step = 1.2 + current * 0.058;
  } else {
    step = 5 + current * 0.075;
  }
  return Number((current + step).toFixed(2));
}

/**
 * Adjusts exit price at Trading expiry so BUY/SELL outcomes follow the admin win rate.
 */
export function resolveControlledTradeExitPrice(params: {
  direction: 'buy' | 'sell';
  entryPrice: number;
  rawExitPrice: number;
  winRatePct: number;
  decimals: number;
  rng?: () => number;
}): number {
  const rng = params.rng ?? defaultRng;
  const wantWin = shouldPlayerWin(params.winRatePct, rng);
  const diff = params.rawExitPrice - params.entryPrice;
  const alreadyMatches =
    Math.abs(diff) > 1e-8 && (params.direction === 'buy' ? diff > 0 : diff < 0) === wantWin;

  if (alreadyMatches) return params.rawExitPrice;

  // Mirror the natural move slightly past entry so chart looks completely organic
  const minStep = 10 ** -Math.min(4, params.decimals) * 2;
  const absMove = Math.max(Math.abs(diff), params.entryPrice * 0.00035, minStep);
  const sign = wantWin
    ? params.direction === 'buy'
      ? 1
      : -1
    : params.direction === 'buy'
      ? -1
      : 1;
  const factor = 10 ** params.decimals;
  return Math.round((params.entryPrice + sign * absMove) * factor) / factor;
}
