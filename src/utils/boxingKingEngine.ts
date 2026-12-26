/**
 * Pure CSPRNG cascading slot engine inspired by JILI Boxing King.
 * Board: 5 reels x 5 rows with stacked symbols, full-reel WILD championship belt,
 * cascading tumbles, progressive combo multiplier (x1 -> x2 -> x3 -> x5 -> x8),
 * Scatter Free Spins, and Buy Bonus trigger.
 */

import { secureRandomInt } from './gameEngines';

export const BK_REELS = 5;
export const BK_ROWS = 5;
export const BK_COMBO_MULTIPLIERS = [1, 2, 3, 5, 8] as const;
export const BK_BUY_BONUS_FACTOR = 45;

export type BkSymbol =
  | 'boxer'     // Red-haired fiery champion
  | 'elder'     // Blue lightning rival
  | 'glove'     // Flaming red boxing glove
  | 'fist'      // Blue wrapped fist
  | 'A'
  | 'K'
  | 'Q'
  | 'J'
  | 'wild'      // Golden championship WILD belt
  | 'scatter';  // Golden Bell SCATTER

export interface BkCell {
  id: string;
  symbol: BkSymbol;
  isNew?: boolean;
}

export type BkGrid = BkCell[][];

export interface BkWinningCell {
  reel: number;
  row: number;
}

export interface BkLineWin {
  symbol: BkSymbol;
  reelsMatched: number;
  ways: number;
  baseWin: number;
}

export interface BkCascadeStep {
  gridBefore: BkGrid;
  winningCells: BkWinningCell[];
  lineWins: BkLineWin[];
  multiplier: number;
  rawWin: number;
  stepWin: number;
  gridAfter: BkGrid;
}

export interface BkSpinOutcome {
  steps: BkCascadeStep[];
  finalGrid: BkGrid;
  totalWin: number;
  scatterCount: number;
  freeSpinsAwarded: number;
  peakMultiplier: number;
}

const BK_WEIGHTS: { symbol: BkSymbol; weight: number }[] = [
  { symbol: 'J', weight: 19 },
  { symbol: 'Q', weight: 17 },
  { symbol: 'K', weight: 15 },
  { symbol: 'A', weight: 13 },
  { symbol: 'fist', weight: 11 },
  { symbol: 'glove', weight: 10 },
  { symbol: 'elder', weight: 7 },
  { symbol: 'boxer', weight: 6 },
  { symbol: 'wild', weight: 5 },
  { symbol: 'scatter', weight: 3 },
];

const BK_TOTAL_WEIGHT = BK_WEIGHTS.reduce((s, w) => s + w.weight, 0);

const BK_PAYTABLE: Record<Exclude<BkSymbol, 'wild' | 'scatter'>, Record<number, number>> = {
  boxer: { 3: 0.7, 4: 1.8, 5: 4.5 },
  elder: { 3: 0.55, 4: 1.4, 5: 3.2 },
  glove: { 3: 0.45, 4: 1.1, 5: 2.5 },
  fist: { 3: 0.38, 4: 0.9, 5: 2.0 },
  A: { 3: 0.25, 4: 0.6, 5: 1.2 },
  K: { 3: 0.2, 4: 0.48, 5: 0.95 },
  Q: { 3: 0.16, 4: 0.38, 5: 0.75 },
  J: { 3: 0.14, 4: 0.32, 5: 0.65 },
};

let bkSeq = 1;
function nextBkId(prefix = 'bk'): string {
  bkSeq += 1;
  return `${prefix}_${bkSeq}`;
}

export function pickBkSymbol(allowWildAndScatter = true, rngFn?: () => number): BkSymbol {
  const pool = allowWildAndScatter
    ? BK_WEIGHTS
    : BK_WEIGHTS.filter((w) => w.symbol !== 'wild' && w.symbol !== 'scatter');
  const total = allowWildAndScatter ? BK_TOTAL_WEIGHT : pool.reduce((s, w) => s + w.weight, 0);
  let roll = secureRandomInt(total, rngFn);
  for (const item of pool) {
    if (roll < item.weight) return item.symbol;
    roll -= item.weight;
  }
  return 'J';
}

/**
 * Generates a 5x5 stacked Boxing King grid (matching the signature stacked reels
 * where middle reel can drop a full stack of WILD belts!).
 */
export function createBkGrid(rngFn?: () => number, forceScatters = 0): BkGrid {
  const grid: BkGrid = Array.from({ length: BK_REELS }, (_, reel) => {
    // Signature Boxing King stacked symbol probability per reel
    const makeStack = secureRandomInt(100, rngFn) < (reel === 2 ? 32 : 24);
    const stackSym =
      reel === 2 && secureRandomInt(100, rngFn) < 42
        ? 'wild'
        : pickBkSymbol(reel >= 1 && reel <= 3, rngFn);

    return Array.from({ length: BK_ROWS }, () => ({
      id: nextBkId('g'),
      symbol: makeStack ? stackSym : pickBkSymbol(reel >= 1 && reel <= 3 || secureRandomInt(100, rngFn) < 25, rngFn),
      isNew: true,
    }));
  });

  if (forceScatters > 0) {
    const placed = new Set<string>();
    let count = 0;
    for (let r = 0; r < BK_REELS && count < forceScatters; r++) {
      const row = secureRandomInt(BK_ROWS, rngFn);
      const key = `${r}:${row}`;
      if (!placed.has(key)) {
        placed.add(key);
        grid[r][row] = { id: nextBkId('sc'), symbol: 'scatter', isNew: true };
        count += 1;
      }
    }
  }

  return grid;
}

export function cloneBkGrid(grid: BkGrid): BkGrid {
  return grid.map((col) => col.map((c) => ({ ...c })));
}

export function getBkMultiplier(cascadeIndex: number, isFreeSpin: boolean): number {
  const table = isFreeSpin ? [2, 3, 5, 8, 12] : BK_COMBO_MULTIPLIERS;
  return table[Math.min(Math.max(0, cascadeIndex), table.length - 1)];
}

export function evaluateBkWins(
  grid: BkGrid,
  bet: number,
): {
  winningCells: BkWinningCell[];
  lineWins: BkLineWin[];
  rawWin: number;
} {
  const safeBet = Math.max(1, Number.isFinite(bet) ? bet : 1);
  const firstReel = grid[0] ?? [];
  const candidates = new Set<Exclude<BkSymbol, 'wild' | 'scatter'>>();
  for (const c of firstReel) {
    if (c.symbol !== 'wild' && c.symbol !== 'scatter') candidates.add(c.symbol);
  }

  const winSet = new Set<string>();
  const lineWins: BkLineWin[] = [];
  let rawWin = 0;

  for (const sym of candidates) {
    let reelsMatched = 0;
    let ways = 1;
    const perReel: number[][] = [];
    for (let r = 0; r < BK_REELS; r++) {
      const hits: number[] = [];
      for (let row = 0; row < grid[r].length; row++) {
        const s = grid[r][row].symbol;
        if (s === sym || s === 'wild') hits.push(row);
      }
      if (hits.length === 0) break;
      reelsMatched += 1;
      ways *= hits.length;
      perReel.push(hits);
    }

    if (reelsMatched >= 3) {
      const factor = BK_PAYTABLE[sym][reelsMatched] ?? 0;
      const baseWin = Math.max(1, Math.round(safeBet * factor * Math.min(ways, 16) * 100) / 100);
      rawWin += baseWin;
      lineWins.push({ symbol: sym, reelsMatched, ways, baseWin });
      for (let r = 0; r < perReel.length; r++) {
        for (const row of perReel[r]) {
          winSet.add(`${r}:${row}`);
        }
      }
    }
  }

  const winningCells: BkWinningCell[] = [...winSet].map((k) => {
    const [reel, row] = k.split(':').map(Number);
    return { reel, row };
  });

  return { winningCells, lineWins, rawWin: Math.round(rawWin * 100) / 100 };
}

export function applyBkCascade(
  grid: BkGrid,
  winningCells: BkWinningCell[],
  rngFn?: () => number,
): BkGrid {
  const winSet = new Set(winningCells.map((c) => `${c.reel}:${c.row}`));
  return grid.map((col, reel) => {
    const survivors: BkCell[] = [];
    for (let row = 0; row < col.length; row++) {
      if (!winSet.has(`${reel}:${row}`)) {
        survivors.push({ ...col[row], isNew: false });
      }
    }
    const needed = BK_ROWS - survivors.length;
    const dropped: BkCell[] = Array.from({ length: needed }, () => ({
      id: nextBkId('d'),
      symbol: pickBkSymbol(reel >= 1 && reel <= 3, rngFn),
      isNew: true,
    }));
    return [...dropped, ...survivors];
  });
}

export function countBkScatters(grid: BkGrid): number {
  let count = 0;
  for (const col of grid) {
    for (const c of col) {
      if (c.symbol === 'scatter') count += 1;
    }
  }
  return count;
}

export function runBkSpin(params: {
  bet: number;
  isFreeSpin?: boolean;
  forceScatters?: number;
  initialGrid?: BkGrid;
  rngFn?: () => number;
  maxCascades?: number;
}): BkSpinOutcome {
  const safeBet = Math.max(1, params.bet);
  const isFree = Boolean(params.isFreeSpin);
  let grid = params.initialGrid
    ? cloneBkGrid(params.initialGrid)
    : createBkGrid(params.rngFn, params.forceScatters ?? 0);
  const steps: BkCascadeStep[] = [];
  let totalWin = 0;
  let peakMultiplier = getBkMultiplier(0, isFree);
  const maxCascades = params.maxCascades ?? 10;

  for (let i = 0; i < maxCascades; i++) {
    const evalRes = evaluateBkWins(grid, safeBet);
    if (evalRes.winningCells.length === 0) break;
    const mult = getBkMultiplier(i, isFree);
    const stepWin = Math.round(evalRes.rawWin * mult);
    totalWin += stepWin;
    peakMultiplier = mult;
    const gridAfter = applyBkCascade(grid, evalRes.winningCells, params.rngFn);
    steps.push({
      gridBefore: cloneBkGrid(grid),
      winningCells: evalRes.winningCells,
      lineWins: evalRes.lineWins,
      multiplier: mult,
      rawWin: evalRes.rawWin,
      stepWin,
      gridAfter: cloneBkGrid(gridAfter),
    });
    grid = gridAfter;
  }

  const scatterCount = countBkScatters(grid);
  const freeSpinsAwarded = scatterCount >= 3 ? (isFree ? 6 : 8 + (scatterCount - 3) * 4) : 0;

  return {
    steps,
    finalGrid: grid,
    totalWin: Math.round(totalWin),
    scatterCount,
    freeSpinsAwarded,
    peakMultiplier,
  };
}
