/**
 * Pure CSPRNG cascading-ways slot engine inspired by Wild Bounty Showdown.
 * Board shape: 6 reels with heights [3, 4, 5, 5, 4, 3] => 3,600 ways to win.
 * Gold-framed winning symbols on reels 2 & 3 transform into WILD for the next cascade.
 * Progressive cascade multiplier doubles each tumble up to x1024 (starts x1 base, x8 free spins).
 */

import { secureRandomInt } from './gameEngines';

export const WB_REEL_HEIGHTS = [3, 4, 5, 5, 4, 3] as const;
export const WB_MULTIPLIERS = [1, 2, 4, 8, 16, 32, 64, 128, 256, 512, 1024] as const;
export const WB_FEATURE_BUY_FACTOR = 75;

export type WbSymbol =
  | 'bandit'
  | 'revolver'
  | 'hat'
  | 'bottle'
  | 'A'
  | 'K'
  | 'Q'
  | 'J'
  | 'wild'
  | 'scatter';

export interface WbCell {
  id: string;
  symbol: WbSymbol;
  gold: boolean;
  isNew?: boolean;
}

export type WbGrid = WbCell[][];

export interface WbWinningCell {
  reel: number;
  row: number;
}

export interface WbLineWin {
  symbol: WbSymbol;
  reelsMatched: number;
  ways: number;
  baseWin: number;
}

export interface WbCascadeStep {
  gridBefore: WbGrid;
  winningCells: WbWinningCell[];
  goldToWildCells: WbWinningCell[];
  lineWins: WbLineWin[];
  multiplier: number;
  rawWin: number;
  stepWin: number;
  gridAfter: WbGrid;
}

export interface WbSpinOutcome {
  steps: WbCascadeStep[];
  finalGrid: WbGrid;
  totalWin: number;
  scatterCount: number;
  freeSpinsAwarded: number;
  peakMultiplier: number;
}

const SYMBOL_WEIGHTS: { symbol: WbSymbol; weight: number }[] = [
  { symbol: 'J', weight: 21 },
  { symbol: 'Q', weight: 19 },
  { symbol: 'K', weight: 17 },
  { symbol: 'A', weight: 15 },
  { symbol: 'bottle', weight: 11 },
  { symbol: 'hat', weight: 9 },
  { symbol: 'revolver', weight: 7 },
  { symbol: 'bandit', weight: 5 },
  { symbol: 'scatter', weight: 3 },
];

const TOTAL_WEIGHT = SYMBOL_WEIGHTS.reduce((sum, s) => sum + s.weight, 0);

// Base paytable factors (multiplied by bet and ways, scaled cleanly for virtual balance)
const PAYTABLE: Record<Exclude<WbSymbol, 'wild' | 'scatter'>, Record<number, number>> = {
  bandit: { 3: 0.6, 4: 1.5, 5: 3.5, 6: 6.0 },
  revolver: { 3: 0.45, 4: 1.1, 5: 2.4, 6: 4.0 },
  hat: { 3: 0.35, 4: 0.8, 5: 1.7, 6: 3.0 },
  bottle: { 3: 0.28, 4: 0.65, 5: 1.3, 6: 2.2 },
  A: { 3: 0.2, 4: 0.45, 5: 0.9, 6: 1.5 },
  K: { 3: 0.16, 4: 0.35, 5: 0.7, 6: 1.2 },
  Q: { 3: 0.14, 4: 0.3, 5: 0.6, 6: 1.0 },
  J: { 3: 0.12, 4: 0.25, 5: 0.5, 6: 0.8 },
};

let cellSeq = 1;

function nextCellId(prefix = 'wb'): string {
  cellSeq += 1;
  return `${prefix}_${cellSeq}`;
}

export function pickRandomWbSymbol(allowScatter: boolean, rngFn?: () => number): WbSymbol {
  const max = allowScatter ? TOTAL_WEIGHT : TOTAL_WEIGHT - 3;
  let roll = secureRandomInt(max, rngFn);
  for (const item of SYMBOL_WEIGHTS) {
    if (!allowScatter && item.symbol === 'scatter') continue;
    if (roll < item.weight) return item.symbol;
    roll -= item.weight;
  }
  return 'J';
}

export function createWbGrid(rngFn?: () => number, forceScatters = 0): WbGrid {
  const grid: WbGrid = WB_REEL_HEIGHTS.map((height, reel) => {
    const col: WbCell[] = [];
    for (let row = 0; row < height; row++) {
      const symbol = pickRandomWbSymbol(true, rngFn);
      // Middle reels (index 2 and 3) can carry Gold-Framed symbols
      const canGold = (reel === 2 || reel === 3) && symbol !== 'scatter' && symbol !== 'wild';
      const gold = canGold && secureRandomInt(100, rngFn) < 28;
      col.push({ id: nextCellId('g'), symbol, gold, isNew: true });
    }
    return col;
  });

  if (forceScatters > 0) {
    const reelChoices = [0, 1, 2, 3, 4, 5];
    let placed = 0;
    for (const r of reelChoices) {
      if (placed >= forceScatters) break;
      const row = secureRandomInt(WB_REEL_HEIGHTS[r], rngFn);
      grid[r][row] = { id: nextCellId('sc'), symbol: 'scatter', gold: false, isNew: true };
      placed += 1;
    }
  }

  return grid;
}

export function cloneWbGrid(grid: WbGrid): WbGrid {
  return grid.map((col) => col.map((c) => ({ ...c })));
}

export function nextCascadeMultiplier(current: number): number {
  const doubled = Math.min(1024, Math.max(1, current * 2));
  return doubled;
}

export function evaluateWbWins(
  grid: WbGrid,
  bet: number,
): {
  winningCells: WbWinningCell[];
  goldToWildCells: WbWinningCell[];
  lineWins: WbLineWin[];
  rawWin: number;
} {
  const safeBet = Math.max(1, Number.isFinite(bet) ? bet : 1);
  const firstReel = grid[0] ?? [];
  const candidateSymbols = new Set<Exclude<WbSymbol, 'wild' | 'scatter'>>();
  for (const c of firstReel) {
    if (c.symbol !== 'scatter' && c.symbol !== 'wild') {
      candidateSymbols.add(c.symbol);
    }
  }

  const winningSet = new Set<string>();
  const goldToWildSet = new Set<string>();
  const lineWins: WbLineWin[] = [];
  let rawWin = 0;

  for (const sym of candidateSymbols) {
    let reelsMatched = 0;
    let ways = 1;
    const matchedPerReel: number[][] = [];

    for (let r = 0; r < grid.length; r++) {
      const hits: number[] = [];
      for (let row = 0; row < grid[r].length; row++) {
        const s = grid[r][row].symbol;
        if (s === sym || s === 'wild') hits.push(row);
      }
      if (hits.length === 0) break;
      reelsMatched += 1;
      ways *= hits.length;
      matchedPerReel.push(hits);
    }

    if (reelsMatched >= 3) {
      const factor = PAYTABLE[sym][reelsMatched] ?? 0;
      const baseWin = Math.max(1, Math.round(safeBet * factor * Math.min(ways, 24) * 100) / 100);
      rawWin += baseWin;
      lineWins.push({ symbol: sym, reelsMatched, ways, baseWin });

      for (let r = 0; r < matchedPerReel.length; r++) {
        for (const row of matchedPerReel[r]) {
          const key = `${r}:${row}`;
          winningSet.add(key);
          if (grid[r][row].gold) {
            goldToWildSet.add(key);
          }
        }
      }
    }
  }

  const winningCells: WbWinningCell[] = [...winningSet].map((k) => {
    const [reel, row] = k.split(':').map(Number);
    return { reel, row };
  });

  const goldToWildCells: WbWinningCell[] = [...goldToWildSet].map((k) => {
    const [reel, row] = k.split(':').map(Number);
    return { reel, row };
  });

  return {
    winningCells,
    goldToWildCells,
    lineWins,
    rawWin: Math.round(rawWin * 100) / 100,
  };
}

export function applyWbCascade(
  grid: WbGrid,
  winningCells: WbWinningCell[],
  goldToWildCells: WbWinningCell[],
  rngFn?: () => number,
): WbGrid {
  const winSet = new Set(winningCells.map((c) => `${c.reel}:${c.row}`));
  const goldSet = new Set(goldToWildCells.map((c) => `${c.reel}:${c.row}`));

  return grid.map((col, reel) => {
    const height = WB_REEL_HEIGHTS[reel];
    const survivors: WbCell[] = [];

    for (let row = 0; row < col.length; row++) {
      const key = `${reel}:${row}`;
      const cell = col[row];
      if (goldSet.has(key)) {
        // Gold-framed symbol transforms into WILD and stays!
        survivors.push({
          id: nextCellId('w'),
          symbol: 'wild',
          gold: false,
          isNew: false,
        });
      } else if (!winSet.has(key)) {
        survivors.push({ ...cell, isNew: false });
      }
    }

    const needed = height - survivors.length;
    const dropped: WbCell[] = [];
    for (let i = 0; i < needed; i++) {
      const symbol = pickRandomWbSymbol(true, rngFn);
      const canGold = (reel === 2 || reel === 3) && symbol !== 'scatter' && symbol !== 'wild';
      const gold = canGold && secureRandomInt(100, rngFn) < 25;
      dropped.push({ id: nextCellId('d'), symbol, gold, isNew: true });
    }

    return [...dropped, ...survivors];
  });
}

export function countWbScatters(grid: WbGrid): number {
  let count = 0;
  for (const col of grid) {
    for (const c of col) {
      if (c.symbol === 'scatter') count += 1;
    }
  }
  return count;
}

export function runWbSpin(params: {
  bet: number;
  startMultiplier?: number;
  isFreeSpin?: boolean;
  forceScatters?: number;
  initialGrid?: WbGrid;
  rngFn?: () => number;
  maxCascades?: number;
}): WbSpinOutcome {
  const safeBet = Math.max(1, params.bet);
  let multiplier = Math.max(1, params.startMultiplier ?? (params.isFreeSpin ? 8 : 1));
  let grid = params.initialGrid ? cloneWbGrid(params.initialGrid) : createWbGrid(params.rngFn, params.forceScatters ?? 0);
  const steps: WbCascadeStep[] = [];
  let totalWin = 0;
  let peakMultiplier = multiplier;
  const maxCascades = params.maxCascades ?? 12;

  for (let i = 0; i < maxCascades; i++) {
    const evalRes = evaluateWbWins(grid, safeBet);
    if (evalRes.winningCells.length === 0) break;

    const stepWin = Math.round(evalRes.rawWin * multiplier);
    totalWin += stepWin;
    peakMultiplier = multiplier;

    const gridAfter = applyWbCascade(grid, evalRes.winningCells, evalRes.goldToWildCells, params.rngFn);
    steps.push({
      gridBefore: cloneWbGrid(grid),
      winningCells: evalRes.winningCells,
      goldToWildCells: evalRes.goldToWildCells,
      lineWins: evalRes.lineWins,
      multiplier,
      rawWin: evalRes.rawWin,
      stepWin,
      gridAfter: cloneWbGrid(gridAfter),
    });

    grid = gridAfter;
    multiplier = nextCascadeMultiplier(multiplier);
  }

  const scatterCount = countWbScatters(grid);
  const freeSpinsAwarded =
    scatterCount >= 3 ? (params.isFreeSpin ? 5 + (scatterCount - 3) * 2 : 10 + (scatterCount - 3) * 2) : 0;

  return {
    steps,
    finalGrid: grid,
    totalWin: Math.round(totalWin),
    scatterCount,
    freeSpinsAwarded,
    peakMultiplier,
  };
}
