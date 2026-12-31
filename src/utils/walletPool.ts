/**
 * Multi-number deposit wallet pool helpers for automatic number rotation.
 */

export const MAX_POOL_NUMBERS = 10;
export const MAX_POOL_TEXT_LEN = 400;

export function parseWalletNumberPool(primary: string, poolRaw?: string): string[] {
  const seen = new Set<string>();
  const out: string[] = [];

  const push = (raw: string) => {
    const clean = raw.trim().slice(0, 32);
    if (!clean || clean.length < 5) return;
    const key = clean.replace(/[\s-]/g, '');
    if (seen.has(key)) return;
    seen.add(key);
    out.push(clean);
  };

  if (typeof poolRaw === 'string' && poolRaw.trim()) {
    for (const part of poolRaw.split(/[\n,;]+/)) {
      push(part);
      if (out.length >= MAX_POOL_NUMBERS) break;
    }
  }

  if (out.length === 0 && typeof primary === 'string' && primary.trim()) {
    push(primary);
  }

  return out;
}

export function sanitizeWalletPoolString(poolRaw: string | undefined): string {
  if (!poolRaw || typeof poolRaw !== 'string') return '';
  const list = parseWalletNumberPool('', poolRaw);
  return list.join('\n').slice(0, MAX_POOL_TEXT_LEN);
}

export interface PickedWalletSlot {
  number: string;
  slotIndex: number; // 0-based
  totalSlots: number;
}

export function pickRotatingWalletNumber(
  numbers: readonly string[],
  fallback: string,
  rng: () => number = Math.random,
): PickedWalletSlot {
  const pool = numbers.length > 0 ? numbers : [fallback.trim() || '01700-000000'];
  const idx = Math.floor(Math.max(0, Math.min(0.999999, rng())) * pool.length);
  return {
    number: pool[idx],
    slotIndex: idx,
    totalSlots: pool.length,
  };
}
