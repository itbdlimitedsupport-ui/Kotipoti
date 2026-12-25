/**
 * Pure CSPRNG engines for 26 new free-to-play arcade, table, mines, plinko,
 * dice, limbo, tower, scratch, keno & roulette virtual-points games.
 */
import { secureRandomInt } from './gameEngines';

/* ── 1. Mines / Treasure Grid (5x5 = 25 tiles) ── */
export function generateMinePositions(mineCount: number, rngFn?: () => number): number[] {
  const safeCount = Math.max(1, Math.min(20, Math.floor(mineCount)));
  const pool = Array.from({ length: 25 }, (_, i) => i);
  const mines: number[] = [];
  for (let i = 0; i < safeCount; i++) {
    const idx = secureRandomInt(pool.length, rngFn);
    mines.push(pool[idx]);
    pool.splice(idx, 1);
  }
  return mines.sort((a, b) => a - b);
}

export function calculateMinesMultiplier(safeRevealed: number, mineCount: number): number {
  if (safeRevealed <= 0) return 1;
  const total = 25;
  const mines = Math.max(1, Math.min(20, mineCount));
  let prob = 1;
  for (let i = 0; i < safeRevealed; i++) {
    prob *= (total - mines - i) / (total - i);
  }
  if (prob <= 0) return 1;
  const mult = 0.96 / prob;
  return Number(Math.max(1.05, Math.min(250, mult)).toFixed(2));
}

/* ── 2. Plinko 8-Row Pegboard ── */
export type PlinkoRisk = 'low' | 'medium' | 'high';

export const PLINKO_MULTIPLIERS: Record<PlinkoRisk, number[]> = {
  low: [5.6, 2.1, 1.1, 1.0, 0.5, 1.0, 1.1, 2.1, 5.6],
  medium: [13, 3, 1.3, 0.7, 0.4, 0.7, 1.3, 3, 13],
  high: [29, 4, 1.5, 0.3, 0.2, 0.3, 1.5, 4, 29],
};

export interface PlinkoDropResult {
  path: ('L' | 'R')[];
  bucketIndex: number;
  multiplier: number;
  payout: number;
}

export function dropPlinkoBall(
  risk: PlinkoRisk,
  stake: number,
  rngFn?: () => number,
): PlinkoDropResult {
  const path: ('L' | 'R')[] = [];
  let rights = 0;
  for (let row = 0; row < 8; row++) {
    const dir = secureRandomInt(2, rngFn) === 1 ? 'R' : 'L';
    path.push(dir);
    if (dir === 'R') rights += 1;
  }
  const bucketIndex = Math.max(0, Math.min(8, rights));
  const multiplier = PLINKO_MULTIPLIERS[risk][bucketIndex];
  return {
    path,
    bucketIndex,
    multiplier,
    payout: stake > 0 ? Math.round(stake * multiplier) : 0,
  };
}

/* ── 3. Coin Flip / Dragon Tiger / Hi-Lo / Andar Bahar ── */
export function flipCoin(rngFn?: () => number): 'heads' | 'tails' {
  return secureRandomInt(2, rngFn) === 0 ? 'heads' : 'tails';
}

export function drawDragonTiger(rngFn?: () => number): {
  dragon: number;
  tiger: number;
  winner: 'dragon' | 'tiger' | 'tie';
} {
  const dragon = secureRandomInt(13, rngFn) + 1;
  const tiger = secureRandomInt(13, rngFn) + 1;
  const winner = dragon > tiger ? 'dragon' : tiger > dragon ? 'tiger' : 'tie';
  return { dragon, tiger, winner };
}

export function drawHiLoCard(prevCard: number, guess: 'high' | 'low', rngFn?: () => number): {
  nextCard: number;
  won: boolean;
  multiplier: number;
} {
  const nextCard = secureRandomInt(13, rngFn) + 1;
  const won = guess === 'high' ? nextCard > prevCard : nextCard < prevCard;
  const winningOuts = guess === 'high' ? Math.max(1, 13 - prevCard) : Math.max(1, prevCard - 1);
  const multiplier = Number(Math.max(1.15, Math.min(11, (13 / winningOuts) * 0.94)).toFixed(2));
  return { nextCard, won, multiplier };
}

export function drawAndarBahar(rngFn?: () => number): {
  jokerCard: number;
  andarCount: number;
  baharCount: number;
  winner: 'andar' | 'bahar';
} {
  const jokerCard = secureRandomInt(13, rngFn) + 1;
  const totalDraws = secureRandomInt(18, rngFn) + 2;
  const winner = totalDraws % 2 === 1 ? 'andar' : 'bahar';
  return {
    jokerCard,
    andarCount: Math.ceil(totalDraws / 2),
    baharCount: Math.floor(totalDraws / 2),
    winner,
  };
}

/* ── 4. Dice Slider / Limbo / Tower / Penalty ── */
export function rollTargetDice(target: number, mode: 'under' | 'over', rngFn?: () => number): {
  roll: number;
  won: boolean;
  multiplier: number;
} {
  const safeTarget = Math.max(5, Math.min(95, Math.floor(target)));
  const roll = secureRandomInt(100, rngFn) + 1;
  const winChance = mode === 'under' ? safeTarget : 100 - safeTarget;
  const multiplier = Number(Math.max(1.04, Math.min(19.2, 96 / Math.max(5, winChance))).toFixed(2));
  const won = mode === 'under' ? roll < safeTarget : roll > safeTarget;
  return { roll, won, multiplier };
}

export function rollLimboShot(targetMult: number, rngFn?: () => number): {
  rolledMult: number;
  won: boolean;
} {
  const raw = rngFn ? rngFn() : secureRandomInt(10_000) / 10_000;
  const clamped = Math.max(0.01, Math.min(0.9995, raw));
  const rolledMult = Number(Math.max(1.0, Math.min(100, Math.floor((0.96 / (1 - clamped)) * 100) / 100)).toFixed(2));
  return { rolledMult, won: rolledMult >= targetMult };
}

export function calculateTowerMultiplier(level: number): number {
  if (level <= 0) return 1;
  return Number(Math.pow(1.46, Math.min(6, level)).toFixed(2));
}

export function shootPenalty(
  pick: 'left' | 'center' | 'right',
  rngFn?: () => number,
): { keeper: 'left' | 'center' | 'right'; goal: boolean } {
  const sides: ('left' | 'center' | 'right')[] = ['left', 'center', 'right'];
  const keeper = sides[secureRandomInt(3, rngFn)];
  return { keeper, goal: pick !== keeper };
}

/* ── 5. Scratch Card / Roulette / Keno / Color Blast ── */
const SCRATCH_SYMBOLS = ['💎', '👑', '🪙', '🍀', '⭐', '🔥'];

export function generateScratchGrid(rngFn?: () => number): {
  cells: string[];
  topSymbol: string;
  topCount: number;
  multiplier: number;
} {
  const cells = Array.from({ length: 9 }, () => SCRATCH_SYMBOLS[secureRandomInt(SCRATCH_SYMBOLS.length, rngFn)]);
  const counts: Record<string, number> = {};
  for (const sym of cells) counts[sym] = (counts[sym] ?? 0) + 1;
  let topSymbol = cells[0];
  let topCount = 0;
  for (const [sym, c] of Object.entries(counts)) {
    if (c > topCount) {
      topCount = c;
      topSymbol = sym;
    }
  }
  const multiplier = topCount >= 5 ? 10 : topCount === 4 ? 5 : topCount === 3 ? 2.5 : 0;
  return { cells, topSymbol, topCount, multiplier };
}

const RED_NUMBERS = new Set([1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36]);

export function spinEuropeanRoulette(rngFn?: () => number): {
  number: number;
  color: 'red' | 'black' | 'green';
} {
  const number = secureRandomInt(37, rngFn);
  const color = number === 0 ? 'green' : RED_NUMBERS.has(number) ? 'red' : 'black';
  return { number, color };
}

export function drawKenoNumbers(picks: number[], rngFn?: () => number): {
  drawn: number[];
  hits: number[];
  multiplier: number;
} {
  const pool = Array.from({ length: 20 }, (_, i) => i + 1);
  const drawn: number[] = [];
  for (let i = 0; i < 6; i++) {
    const idx = secureRandomInt(pool.length, rngFn);
    drawn.push(pool[idx]);
    pool.splice(idx, 1);
  }
  drawn.sort((a, b) => a - b);
  const pickSet = new Set(picks);
  const hits = drawn.filter((n) => pickSet.has(n));
  const multTable: Record<number, number> = { 0: 0, 1: 0, 2: 1.5, 3: 4, 4: 12, 5: 35 };
  return { drawn, hits, multiplier: multTable[hits.length] ?? 0 };
}

export const BLAST_COLORS = [
  { id: 'ruby', label: 'রুবি লাল', hex: '#EF4444' },
  { id: 'amber', label: 'গোল্ড', hex: '#F59E0B' },
  { id: 'emerald', label: 'এমেরাল্ড', hex: '#10B981' },
  { id: 'cyan', label: 'সায়ান', hex: '#06B6D4' },
  { id: 'violet', label: 'ভায়োলেট', hex: '#8B5CF6' },
  { id: 'pink', label: 'রোজ পিংক', hex: '#EC4899' },
] as const;

export function drawColorBlast(rngFn?: () => number): (typeof BLAST_COLORS)[number] {
  return BLAST_COLORS[secureRandomInt(BLAST_COLORS.length, rngFn)];
}

/* ── 6. 7 Up Down Dice Engine ── */
export type SevenUpDownChoice = 'down' | 'seven' | 'up';

export interface SevenUpDownResult {
  die1: number;
  die2: number;
  sum: number;
  outcome: SevenUpDownChoice;
}

export function drawSevenUpDown(rngFn?: () => number): SevenUpDownResult {
  const die1 = secureRandomInt(6, rngFn) + 1;
  const die2 = secureRandomInt(6, rngFn) + 1;
  const sum = die1 + die2;
  const outcome: SevenUpDownChoice = sum < 7 ? 'down' : sum > 7 ? 'up' : 'seven';
  return { die1, die2, sum, outcome };
}

export function calculateSevenUpDownPayout(
  choice: SevenUpDownChoice,
  stake: number,
  result: SevenUpDownResult,
): number {
  if (stake <= 0 || choice !== result.outcome) return 0;
  return Math.round(stake * (choice === 'seven' ? 5 : 2));
}

/* ── 7. Playing Cards, Dragon Tiger Royal & 5-Card Poker ── */
export type CardSuit = 'spades' | 'hearts' | 'diamonds' | 'clubs';
export const CARD_SUITS: readonly CardSuit[] = ['spades', 'hearts', 'diamonds', 'clubs'];

export interface PlayingCard {
  rank: number; // 1 = A, 2..10, 11 = J, 12 = Q, 13 = K
  suit: CardSuit;
}

export function formatCardRank(rank: number): string {
  if (rank === 1) return 'A';
  if (rank === 11) return 'J';
  if (rank === 12) return 'Q';
  if (rank === 13) return 'K';
  return String(rank);
}

export function drawDragonTigerRoyal(rngFn?: () => number): {
  dragon: PlayingCard;
  tiger: PlayingCard;
  winner: 'dragon' | 'tiger' | 'tie';
  suitedTie: boolean;
} {
  const dragon: PlayingCard = {
    rank: secureRandomInt(13, rngFn) + 1,
    suit: CARD_SUITS[secureRandomInt(4, rngFn)],
  };
  const tiger: PlayingCard = {
    rank: secureRandomInt(13, rngFn) + 1,
    suit: CARD_SUITS[secureRandomInt(4, rngFn)],
  };
  const winner = dragon.rank > tiger.rank ? 'dragon' : tiger.rank > dragon.rank ? 'tiger' : 'tie';
  return { dragon, tiger, winner, suitedTie: winner === 'tie' && dragon.suit === tiger.suit };
}

export function buildShuffledDeck(rngFn?: () => number): PlayingCard[] {
  const deck: PlayingCard[] = [];
  for (const suit of CARD_SUITS) {
    for (let rank = 1; rank <= 13; rank++) {
      deck.push({ rank, suit });
    }
  }
  for (let i = deck.length - 1; i > 0; i--) {
    const j = secureRandomInt(i + 1, rngFn);
    const tmp = deck[i];
    deck[i] = deck[j];
    deck[j] = tmp;
  }
  return deck;
}

export function evaluatePokerHand(hand: PlayingCard[]): {
  labelBn: string;
  labelEn: string;
  multiplier: number;
} {
  if (hand.length !== 5) return { labelBn: 'হাই কার্ড', labelEn: 'High Card', multiplier: 0 };
  const ranks = hand.map((c) => c.rank).sort((a, b) => a - b);
  const suits = new Set(hand.map((c) => c.suit));
  const isFlush = suits.size === 1;
  const counts = new Map<number, number>();
  for (const r of ranks) counts.set(r, (counts.get(r) ?? 0) + 1);
  const freq = Array.from(counts.values()).sort((a, b) => b - a);
  const uniqueRanks = Array.from(new Set(ranks));
  const isRoyalSeq =
    uniqueRanks.length === 5 &&
    ranks[0] === 1 &&
    ranks[1] === 10 &&
    ranks[2] === 11 &&
    ranks[3] === 12 &&
    ranks[4] === 13;
  const isNormalSeq = uniqueRanks.length === 5 && ranks[4] - ranks[0] === 4;
  const isStraight = isRoyalSeq || isNormalSeq;

  if (isFlush && isRoyalSeq) return { labelBn: 'রয়্যাল ফ্লাশ!', labelEn: 'Royal Flush', multiplier: 250 };
  if (isFlush && isStraight) return { labelBn: 'স্ট্রেট ফ্লাশ!', labelEn: 'Straight Flush', multiplier: 50 };
  if (freq[0] === 4) return { labelBn: 'ফোর অফ এ কাইন্ড!', labelEn: 'Four of a Kind', multiplier: 25 };
  if (freq[0] === 3 && freq[1] === 2) return { labelBn: 'ফুল হাউস!', labelEn: 'Full House', multiplier: 9 };
  if (isFlush) return { labelBn: 'ফ্লাশ!', labelEn: 'Flush', multiplier: 6 };
  if (isStraight) return { labelBn: 'স্ট্রেট!', labelEn: 'Straight', multiplier: 4 };
  if (freq[0] === 3) return { labelBn: 'থ্রি অফ এ কাইন্ড', labelEn: 'Three of a Kind', multiplier: 3 };
  if (freq[0] === 2 && freq[1] === 2) return { labelBn: 'টু পেয়ার', labelEn: 'Two Pair', multiplier: 2 };
  // Jacks or Better (J=11, Q=12, K=13, A=1)
  for (const [r, c] of counts.entries()) {
    if (c === 2 && (r === 1 || r >= 11)) {
      return { labelBn: 'জ্যাকস বা তার বড় পেয়ার', labelEn: 'Jacks or Better', multiplier: 1 };
    }
  }
  return { labelBn: 'মিলেনি', labelEn: 'No Win', multiplier: 0 };
}

/* ── 8. Speed Bingo Lottery Engine ── */
export function drawBingoCardAndBalls(rngFn?: () => number): {
  card: number[];
  drawn: number[];
  matched: number[];
  multiplier: number;
} {
  const pool = Array.from({ length: 25 }, (_, i) => i + 1);
  const card: number[] = [];
  for (let i = 0; i < 9; i++) {
    const idx = secureRandomInt(pool.length, rngFn);
    card.push(pool[idx]);
    pool.splice(idx, 1);
  }
  const drawPool = Array.from({ length: 25 }, (_, i) => i + 1);
  const drawn: number[] = [];
  for (let i = 0; i < 10; i++) {
    const idx = secureRandomInt(drawPool.length, rngFn);
    drawn.push(drawPool[idx]);
    drawPool.splice(idx, 1);
  }
  const drawnSet = new Set(drawn);
  const matched = card.filter((n) => drawnSet.has(n));
  const m = matched.length;
  const multiplier = m >= 7 ? 20 : m === 6 ? 8 : m === 5 ? 3.5 : m === 4 ? 1.5 : 0;
  return { card, drawn: drawn.sort((a, b) => a - b), matched, multiplier };
}

