/**
 * Pure CSPRNG Ice Fishing Live wheel engine.
 * 53-segment Arctic bonus wheel with:
 * - white (1:1 Leaf White)
 * - slate (1:1 Leaf Blue/Slate)
 * - lil_blues (LIL' BLUES fish bonus draw: 3x..100x)
 * - big_oranges (BIG ORANGES fish bonus draw: 4x..200x)
 * - huge_reds (HUGE REDS fish bonus draw: 10x..500x)
 */

import { secureRandomInt } from './gameEngines';

export type IceBetSpot = 'white' | 'slate' | 'lil_blues' | 'big_oranges' | 'huge_reds';

export interface IceWheelSegment {
  index: number;
  spot: IceBetSpot;
  label: string;
  color: string;
  textColor: string;
}

const PATTERN: IceBetSpot[] = [
  'white', 'slate', 'white', 'slate', 'lil_blues',
  'white', 'slate', 'white', 'slate', 'big_oranges',
  'white', 'slate', 'white', 'slate', 'lil_blues',
  'white', 'slate', 'white', 'slate', 'huge_reds',
  'white', 'slate', 'white', 'slate', 'lil_blues',
  'white', 'slate', 'white', 'slate', 'big_oranges',
  'white', 'slate', 'white', 'slate', 'lil_blues',
  'white', 'slate', 'white', 'slate', 'white',
  'slate', 'lil_blues', 'white', 'slate', 'big_oranges',
  'white', 'slate', 'white', 'slate', 'huge_reds',
  'white', 'slate', 'lil_blues',
];

const SPOT_META: Record<IceBetSpot, { label: string; color: string; textColor: string }> = {
  white: { label: '1:1', color: '#E2E8F0', textColor: '#0F172A' },
  slate: { label: '1:1', color: '#477087', textColor: '#F8FAFC' },
  lil_blues: { label: "LIL' BLUES", color: '#0284C7', textColor: '#FFFFFF' },
  big_oranges: { label: 'BIG ORANGES', color: '#EA580C', textColor: '#FFFFFF' },
  huge_reds: { label: 'HUGE REDS', color: '#DC2626', textColor: '#FFFFFF' },
};

export const ICE_WHEEL_SEGMENTS: IceWheelSegment[] = PATTERN.map((spot, index) => ({
  index,
  spot,
  ...SPOT_META[spot],
}));

export const ICE_BONUS_TABLES: Record<'lil_blues' | 'big_oranges' | 'huge_reds', number[]> = {
  lil_blues: [3, 4, 5, 6, 8, 10, 12, 15, 25, 50],
  big_oranges: [4, 5, 8, 10, 15, 20, 30, 50, 100],
  huge_reds: [10, 15, 20, 25, 40, 60, 100, 200, 500],
};

export interface IceRoundOutcome {
  segmentIndex: number;
  segment: IceWheelSegment;
  bonusMultiplier: number; // 1 for leaf 1:1 wins, or fish draw multiplier for bonus spots
  totalStake: number;
  totalPayout: number;
}

export function drawIceBonusMultiplier(
  spot: 'lil_blues' | 'big_oranges' | 'huge_reds',
  rngFn?: () => number,
): number {
  const table = ICE_BONUS_TABLES[spot];
  // Weight slightly toward lower/mid values while keeping high multipliers genuinely possible
  const roll = secureRandomInt(100, rngFn);
  if (roll < 42) return table[secureRandomInt(Math.min(3, table.length), rngFn)];
  if (roll < 78) return table[Math.min(table.length - 1, 3 + secureRandomInt(Math.min(3, table.length - 3), rngFn))];
  return table[Math.min(table.length - 1, Math.max(0, table.length - 3 + secureRandomInt(3, rngFn)))];
}

export function resolveIceFishingRound(
  bets: Partial<Record<IceBetSpot, number>>,
  rngFn?: () => number,
): IceRoundOutcome {
  const segmentIndex = secureRandomInt(ICE_WHEEL_SEGMENTS.length, rngFn);
  const segment = ICE_WHEEL_SEGMENTS[segmentIndex];
  const isBonus = segment.spot === 'lil_blues' || segment.spot === 'big_oranges' || segment.spot === 'huge_reds';
  const bonusMultiplier = isBonus
    ? drawIceBonusMultiplier(segment.spot as 'lil_blues' | 'big_oranges' | 'huge_reds', rngFn)
    : 1;

  let totalStake = 0;
  let totalPayout = 0;
  for (const spot of Object.keys(bets) as IceBetSpot[]) {
    const amt = Math.max(0, Math.round(Number(bets[spot] ?? 0)));
    totalStake += amt;
    if (amt > 0 && spot === segment.spot) {
      totalPayout += isBonus ? amt * bonusMultiplier : amt * 2;
    }
  }

  return {
    segmentIndex,
    segment,
    bonusMultiplier,
    totalStake,
    totalPayout: Math.round(totalPayout),
  };
}
