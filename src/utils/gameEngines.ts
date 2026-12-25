/**
 * Pure CSPRNG-backed free-to-play virtual points game engines.
 * No real-money wagering, strictly for interactive simulation & entertainment.
 */

export type WinGoColor = 'green' | 'red' | 'purple';

export interface WinGoResult {
  digit: number;
  colors: WinGoColor[];
  size: 'big' | 'small';
}

export interface K3Result {
  dice: [number, number, number];
  sum: number;
  size: 'big' | 'small';
  parity: 'odd' | 'even';
  isTriple: boolean;
}

export interface D5Result {
  digits: [number, number, number, number, number];
  sum: number;
  size: 'big' | 'small';
  parity: 'odd' | 'even';
}

export interface SlotResult {
  grid: string[][];
  winningLines: number[];
  multiplier: number;
  payout: number;
}

export interface WheelSegment {
  label: string;
  multiplier: number;
  color: string;
}

export interface CardDrawResult {
  playerCards: number[];
  bankerCards: number[];
  playerTotal: number;
  bankerTotal: number;
  winner: 'player' | 'banker' | 'tie';
}

export const SLOT_SYMBOLS = ['🔥', '💧', '⚡', '💎', '👑', '7️⃣'];

export const WHEEL_SEGMENTS: WheelSegment[] = [
  { label: '1x', multiplier: 1, color: '#0EA5E9' },
  { label: '2x', multiplier: 2, color: '#8B5CF6' },
  { label: '0x', multiplier: 0, color: '#334155' },
  { label: '5x', multiplier: 5, color: '#F59E0B' },
  { label: '1x', multiplier: 1, color: '#10B981' },
  { label: '0x', multiplier: 0, color: '#334155' },
  { label: '2x', multiplier: 2, color: '#EC4899' },
  { label: '10x', multiplier: 10, color: '#EF4444' },
];

export function secureRandomInt(maxExclusive: number, rngFn?: () => number): number {
  if (maxExclusive <= 1) return 0;
  if (rngFn) {
    return Math.floor(Math.max(0, Math.min(0.999999999, rngFn())) * maxExclusive);
  }
  if (typeof globalThis.crypto !== 'undefined' && typeof globalThis.crypto.getRandomValues === 'function') {
    const arr = new Uint32Array(1);
    const limit = Math.floor(0x100000000 / maxExclusive) * maxExclusive;
    while (true) {
      globalThis.crypto.getRandomValues(arr);
      if (arr[0] < limit) {
        return arr[0] % maxExclusive;
      }
    }
  }
  return Math.floor(Math.random() * maxExclusive);
}

export function drawWinGoResult(rngFn?: () => number): WinGoResult {
  const digit = secureRandomInt(10, rngFn);
  const colors: WinGoColor[] =
    digit === 0
      ? ['red', 'purple']
      : digit === 5
        ? ['green', 'purple']
        : digit % 2 === 0
          ? ['red']
          : ['green'];
  const size = digit >= 5 ? 'big' : 'small';
  return { digit, colors, size };
}

export function calculateWinGoPayout(
  pickType: 'color' | 'size' | 'digit',
  pickValue: string,
  stake: number,
  result: WinGoResult,
): number {
  if (stake <= 0) return 0;
  if (pickType === 'digit') {
    return Number(pickValue) === result.digit ? Math.round(stake * 9) : 0;
  }
  if (pickType === 'size') {
    return pickValue === result.size ? Math.round(stake * 1.96) : 0;
  }
  if (pickType === 'color') {
    if (pickValue === 'purple') {
      return result.colors.includes('purple') ? Math.round(stake * 4.5) : 0;
    }
    if (result.colors.includes(pickValue as WinGoColor)) {
      return result.colors.includes('purple') ? Math.round(stake * 1.47) : Math.round(stake * 1.96);
    }
  }
  return 0;
}

export function drawK3Dice(rngFn?: () => number): K3Result {
  const d1 = secureRandomInt(6, rngFn) + 1;
  const d2 = secureRandomInt(6, rngFn) + 1;
  const d3 = secureRandomInt(6, rngFn) + 1;
  const sum = d1 + d2 + d3;
  return {
    dice: [d1, d2, d3],
    sum,
    size: sum >= 11 ? 'big' : 'small',
    parity: sum % 2 === 0 ? 'even' : 'odd',
    isTriple: d1 === d2 && d2 === d3,
  };
}

export function calculateK3Payout(pick: 'big' | 'small' | 'odd' | 'even' | 'triple', stake: number, res: K3Result): number {
  if (stake <= 0) return 0;
  if (pick === 'triple') return res.isTriple ? Math.round(stake * 24) : 0;
  if (res.isTriple) return 0;
  if (pick === 'big' || pick === 'small') return res.size === pick ? Math.round(stake * 1.96) : 0;
  return res.parity === pick ? Math.round(stake * 1.96) : 0;
}

export function draw5DNumbers(rngFn?: () => number): D5Result {
  const digits: [number, number, number, number, number] = [
    secureRandomInt(10, rngFn),
    secureRandomInt(10, rngFn),
    secureRandomInt(10, rngFn),
    secureRandomInt(10, rngFn),
    secureRandomInt(10, rngFn),
  ];
  const sum = digits.reduce((acc, n) => acc + n, 0);
  return {
    digits,
    sum,
    size: sum >= 23 ? 'big' : 'small',
    parity: sum % 2 === 0 ? 'even' : 'odd',
  };
}

export function spinSlot3x3(stake: number, rngFn?: () => number): SlotResult {
  const grid: string[][] = Array.from({ length: 3 }, () =>
    Array.from({ length: 3 }, () => SLOT_SYMBOLS[secureRandomInt(SLOT_SYMBOLS.length, rngFn)]),
  );

  const winningLines: number[] = [];
  let multiplier = 0;

  for (let row = 0; row < 3; row++) {
    const [a, b, c] = grid[row];
    if (a === b && b === c) {
      winningLines.push(row);
      multiplier += a === '7️⃣' ? 12 : a === '👑' ? 8 : a === '💎' ? 5 : 3;
    } else if (row === 1 && (a === b || b === c || a === c)) {
      winningLines.push(row);
      multiplier += 1.5;
    }
  }

  const payout = stake > 0 ? Math.round(stake * multiplier) : 0;
  return { grid, winningLines, multiplier, payout };
}

export function generateCrashPoint(rngFn?: () => number): number {
  const raw = rngFn ? rngFn() : secureRandomInt(10_000) / 10_000;
  const clamped = Math.max(0.01, Math.min(0.9999, raw));
  const val = Math.floor((0.96 / (1 - clamped)) * 100) / 100;
  return Math.max(1.05, Math.min(18, val));
}

export function spinCrazyWheel(rngFn?: () => number): { index: number; segment: WheelSegment } {
  const index = secureRandomInt(WHEEL_SEGMENTS.length, rngFn);
  return { index, segment: WHEEL_SEGMENTS[index] };
}

export function drawPlayerBanker(rngFn?: () => number): CardDrawResult {
  const drawCard = () => secureRandomInt(13, rngFn) + 1;
  const cardVal = (n: number) => (n >= 10 ? 0 : n);

  const playerCards = [drawCard(), drawCard()];
  const bankerCards = [drawCard(), drawCard()];

  const playerTotal = (cardVal(playerCards[0]) + cardVal(playerCards[1])) % 10;
  const bankerTotal = (cardVal(bankerCards[0]) + cardVal(bankerCards[1])) % 10;

  const winner: CardDrawResult['winner'] =
    playerTotal > bankerTotal ? 'player' : bankerTotal > playerTotal ? 'banker' : 'tie';

  return { playerCards, bankerCards, playerTotal, bankerTotal, winner };
}
