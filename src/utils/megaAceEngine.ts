/**
 * Pure CSPRNG cascading card-slot engine inspired by JILI Mega Ace (9000 WAYS).
 * 6 reels with variable-height stacked playing cards (total height 6 rows per reel),
 * Gold-framed card -> Joker WILD transformation, EX x2 x3 x4 x5 multiplier ladder,
 * stacked Golden Coin SCATTER reels, Free Spins, and Buy Bonus.
 */

import { secureRandomInt } from './gameEngines';

export const MA_REELS = 6;
export const MA_ROWS_PER_REEL = 6;
export const MA_BASE_MULTIPLIERS = [1, 2, 3, 5] as const;
export const MA_FREE_MULTIPLIERS = [2, 4, 6, 10] as const;
export const MA_BUY_BONUS_FACTOR = 50;

export type MaSymbol =
  | 'ace'
  | 'K'
  | 'Q'
  | 'J'
  | '9'
  | '8'
  | '7'
  | 'spade'
  | 'heart'
  | 'diamond'
  | 'club'
  | 'wild'
  | 'scatter';

export interface MaCardBlock {
  id: string;
  symbol: MaSymbol;
  span: number;       // 1..3 rows tall (Mega Ace variable card stacks!)
  gold: boolean;      // Gold-framed card transforms to WILD when matched
  isNew?: boolean;
}

export type MaBoard = MaCardBlock[][];

export interface MaWinRef {
  reel: number;
  index: number;
}

export interface MaLineWin {
  symbol: MaSymbol;
  reelsMatched: number;
  ways: number;
  baseWin: number;
}

export interface MaCascadeStep {
  boardBefore: MaBoard;
  winningCards: MaWinRef[];
  goldToWildCards: MaWinRef[];
  lineWins: MaLineWin[];
  multiplier: number;
  rawWin: number;
  stepWin: number;
  boardAfter: MaBoard;
}

export interface MaSpinOutcome {
  steps: MaCascadeStep[];
  finalBoard: MaBoard;
  totalWin: number;
  scatterCount: number;
  freeSpinsAwarded: number;
  peakMultiplier: number;
}

const MA_WEIGHTS: { symbol: MaSymbol; weight: number }[] = [
  { symbol: 'club', weight: 16 },
  { symbol: 'diamond', weight: 16 },
  { symbol: 'heart', weight: 15 },
  { symbol: 'spade', weight: 15 },
  { symbol: '7', weight: 12 },
  { symbol: '8', weight: 11 },
  { symbol: '9', weight: 10 },
  { symbol: 'J', weight: 8 },
  { symbol: 'Q', weight: 7 },
  { symbol: 'K', weight: 6 },
  { symbol: 'ace', weight: 4 },
  { symbol: 'scatter', weight: 3 },
];

const MA_TOTAL_WEIGHT = MA_WEIGHTS.reduce((s, w) => s + w.weight, 0);

const MA_PAYTABLE: Record<Exclude<MaSymbol, 'wild' | 'scatter'>, Record<number, number>> = {
  ace: { 3: 0.7, 4: 1.8, 5: 3.8, 6: 7.0 },
  K: { 3: 0.5, 4: 1.2, 5: 2.6, 6: 4.8 },
  Q: { 3: 0.4, 4: 0.95, 5: 2.0, 6: 3.6 },
  J: { 3: 0.34, 4: 0.8, 5: 1.6, 6: 2.9 },
  '9': { 3: 0.25, 4: 0.6, 5: 1.2, 6: 2.1 },
  '8': { 3: 0.22, 4: 0.52, 5: 1.0, 6: 1.8 },
  '7': { 3: 0.2, 4: 0.46, 5: 0.9, 6: 1.5 },
  spade: { 3: 0.16, 4: 0.36, 5: 0.7, 6: 1.2 },
  heart: { 3: 0.16, 4: 0.36, 5: 0.7, 6: 1.2 },
  diamond: { 3: 0.14, 4: 0.3, 5: 0.6, 6: 1.0 },
  club: { 3: 0.14, 4: 0.3, 5: 0.6, 6: 1.0 },
};

let maSeq = 1;
function nextMaId(prefix = 'ma'): string {
  maSeq += 1;
  return `${prefix}_${maSeq}`;
}

export function pickMaSymbol(allowScatter = true, rngFn?: () => number): MaSymbol {
  const max = allowScatter ? MA_TOTAL_WEIGHT : MA_TOTAL_WEIGHT - 3;
  let roll = secureRandomInt(max, rngFn);
  for (const w of MA_WEIGHTS) {
    if (!allowScatter && w.symbol === 'scatter') continue;
    if (roll < w.weight) return w.symbol;
    roll -= w.weight;
  }
  return 'club';
}

function fillMaReel(reel: number, rowsNeeded: number, rngFn?: () => number): MaCardBlock[] {
  const blocks: MaCardBlock[] = [];
  let remaining = rowsNeeded;
  while (remaining > 0) {
    const canBig = remaining >= 2 && secureRandomInt(100, rngFn) < 28;
    const span = canBig ? (remaining >= 3 && secureRandomInt(100, rngFn) < 35 ? 3 : 2) : 1;
    const symbol = pickMaSymbol(true, rngFn);
    const canGold = reel >= 1 && reel <= 4 && symbol !== 'scatter' && symbol !== 'wild';
    const gold = canGold && secureRandomInt(100, rngFn) < 24;
    blocks.push({ id: nextMaId('c'), symbol, span, gold, isNew: true });
    remaining -= span;
  }
  return blocks;
}

export function createMaBoard(rngFn?: () => number, forceScatters = 0): MaBoard {
  const board: MaBoard = Array.from({ length: MA_REELS }, (_, reel) =>
    fillMaReel(reel, MA_ROWS_PER_REEL, rngFn),
  );
  if (forceScatters > 0) {
    let placed = 0;
    for (let r = 0; r < MA_REELS && placed < forceScatters; r++) {
      if (board[r].length > 0) {
        const idx = secureRandomInt(board[r].length, rngFn);
        board[r][idx] = { ...board[r][idx], symbol: 'scatter', gold: false, isNew: true };
        placed += 1;
      }
    }
  }
  return board;
}

export function cloneMaBoard(board: MaBoard): MaBoard {
  return board.map((col) => col.map((b) => ({ ...b })));
}

export function getMaMultiplier(cascadeIndex: number, isFreeSpin: boolean): number {
  const arr = isFreeSpin ? MA_FREE_MULTIPLIERS : MA_BASE_MULTIPLIERS;
  return arr[Math.min(Math.max(0, cascadeIndex), arr.length - 1)];
}

export function evaluateMaWins(
  board: MaBoard,
  bet: number,
): {
  winningCards: MaWinRef[];
  goldToWildCards: MaWinRef[];
  lineWins: MaLineWin[];
  rawWin: number;
} {
  const safeBet = Math.max(1, Number.isFinite(bet) ? bet : 1);
  const firstReel = board[0] ?? [];
  const candidates = new Set<Exclude<MaSymbol, 'wild' | 'scatter'>>();
  for (const b of firstReel) {
    if (b.symbol !== 'wild' && b.symbol !== 'scatter') candidates.add(b.symbol);
  }

  const winSet = new Set<string>();
  const goldSet = new Set<string>();
  const lineWins: MaLineWin[] = [];
  let rawWin = 0;

  for (const sym of candidates) {
    let reelsMatched = 0;
    let ways = 1;
    const matchedIndices: number[][] = [];
    for (let r = 0; r < MA_REELS; r++) {
      const hits: number[] = [];
      for (let idx = 0; idx < board[r].length; idx++) {
        const s = board[r][idx].symbol;
        if (s === sym || s === 'wild') hits.push(idx);
      }
      if (hits.length === 0) break;
      reelsMatched += 1;
      ways *= hits.length;
      matchedIndices.push(hits);
    }

    if (reelsMatched >= 3) {
      const factor = MA_PAYTABLE[sym][reelsMatched] ?? 0;
      const baseWin = Math.max(1, Math.round(safeBet * factor * Math.min(ways, 20) * 100) / 100);
      rawWin += baseWin;
      lineWins.push({ symbol: sym, reelsMatched, ways, baseWin });
      for (let r = 0; r < matchedIndices.length; r++) {
        for (const idx of matchedIndices[r]) {
          const key = `${r}:${idx}`;
          winSet.add(key);
          if (board[r][idx].gold) goldSet.add(key);
        }
      }
    }
  }

  const winningCards: MaWinRef[] = [...winSet].map((k) => {
    const [reel, index] = k.split(':').map(Number);
    return { reel, index };
  });
  const goldToWildCards: MaWinRef[] = [...goldSet].map((k) => {
    const [reel, index] = k.split(':').map(Number);
    return { reel, index };
  });
  return { winningCards, goldToWildCards, lineWins, rawWin: Math.round(rawWin * 100) / 100 };
}

export function applyMaCascade(
  board: MaBoard,
  winningCards: MaWinRef[],
  goldToWildCards: MaWinRef[],
  rngFn?: () => number,
): MaBoard {
  const winSet = new Set(winningCards.map((c) => `${c.reel}:${c.index}`));
  const goldSet = new Set(goldToWildCards.map((c) => `${c.reel}:${c.index}`));
  return board.map((col, reel) => {
    const survivors: MaCardBlock[] = [];
    for (let idx = 0; idx < col.length; idx++) {
      const key = `${reel}:${idx}`;
      const block = col[idx];
      if (goldSet.has(key)) {
        survivors.push({ ...block, id: nextMaId('w'), symbol: 'wild', gold: false, isNew: false });
      } else if (!winSet.has(key)) {
        survivors.push({ ...block, isNew: false });
      }
    }
    const usedRows = survivors.reduce((s, b) => s + b.span, 0);
    const missingRows = Math.max(0, MA_ROWS_PER_REEL - usedRows);
    const dropped = fillMaReel(reel, missingRows, rngFn);
    return [...dropped, ...survivors];
  });
}

export function countMaScatters(board: MaBoard): number {
  let count = 0;
  for (const col of board) {
    for (const b of col) {
      if (b.symbol === 'scatter') count += 1;
    }
  }
  return count;
}

export function runMaSpin(params: {
  bet: number;
  isFreeSpin?: boolean;
  forceScatters?: number;
  initialBoard?: MaBoard;
  rngFn?: () => number;
  maxCascades?: number;
}): MaSpinOutcome {
  const safeBet = Math.max(1, params.bet);
  const isFree = Boolean(params.isFreeSpin);
  let board = params.initialBoard
    ? cloneMaBoard(params.initialBoard)
    : createMaBoard(params.rngFn, params.forceScatters ?? 0);
  const steps: MaCascadeStep[] = [];
  let totalWin = 0;
  let peakMultiplier = getMaMultiplier(0, isFree);
  const maxCascades = params.maxCascades ?? 10;

  for (let i = 0; i < maxCascades; i++) {
    const evalRes = evaluateMaWins(board, safeBet);
    if (evalRes.winningCards.length === 0) break;
    const mult = getMaMultiplier(i, isFree);
    const stepWin = Math.round(evalRes.rawWin * mult);
    totalWin += stepWin;
    peakMultiplier = mult;
    const boardAfter = applyMaCascade(board, evalRes.winningCards, evalRes.goldToWildCards, params.rngFn);
    steps.push({
      boardBefore: cloneMaBoard(board),
      winningCards: evalRes.winningCards,
      goldToWildCards: evalRes.goldToWildCards,
      lineWins: evalRes.lineWins,
      multiplier: mult,
      rawWin: evalRes.rawWin,
      stepWin,
      boardAfter: cloneMaBoard(boardAfter),
    });
    board = boardAfter;
  }

  const scatterCount = countMaScatters(board);
  const freeSpinsAwarded = scatterCount >= 3 ? (isFree ? 6 : 10 + (scatterCount - 3) * 2) : 0;

  return {
    steps,
    finalBoard: board,
    totalWin: Math.round(totalWin),
    scatterCount,
    freeSpinsAwarded,
    peakMultiplier,
  };
}
