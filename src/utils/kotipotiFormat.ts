/**
 * Pure formatting and helper utilities for Kotipoti (unit-testable with node:test).
 */

export function formatBdt(amount: number, showDecimals = true): string {
  const safe = Number.isFinite(amount) ? Math.max(0, amount) : 0;
  const formatted = new Intl.NumberFormat('en-IN', {
    minimumFractionDigits: showDecimals ? 2 : 0,
    maximumFractionDigits: showDecimals ? 2 : 0,
  }).format(safe);
  return `৳ ${formatted}`;
}

export function generateReferralCode(seedText: string): string {
  const clean = seedText.replace(/[^a-zA-Z0-9]/g, '').toLowerCase();
  const prefix = clean.slice(0, 3) || 'ktp';
  let hash = 0;
  for (let i = 0; i < seedText.length; i++) {
    hash = (hash * 31 + seedText.charCodeAt(i)) >>> 0;
  }
  const suffix = String(1000 + (hash % 8999));
  return `${prefix}${suffix}`;
}

export function validateBdPhone(raw: string): { valid: boolean; normalized: string; message?: string } {
  const digits = raw.replace(/\D/g, '');
  if (digits.length === 10 && digits.startsWith('1')) {
    return { valid: true, normalized: `+880${digits}` };
  }
  if (digits.length === 11 && digits.startsWith('01')) {
    return { valid: true, normalized: `+880${digits.slice(1)}` };
  }
  if (digits.length === 13 && digits.startsWith('8801')) {
    return { valid: true, normalized: `+${digits}` };
  }
  return {
    valid: false,
    normalized: raw,
    message: 'সঠিক বাংলাদেশি মোবাইল নম্বর দিন (যেমন: 017XXXXXXXX)।',
  };
}

export function sanitizeDemoAmount(value: string): number {
  const n = Number.parseFloat(value.replace(/[^\d.]/g, ''));
  if (!Number.isFinite(n) || n <= 0) return 0;
  return Math.min(100_000, Math.round(n));
}

export interface BonusTurnoverCalc {
  bonusAmount: number;
  totalCredit: number;
  turnoverAdded: number;
  bonusPercentApplied: number;
}

export function calculateBonusAndTurnover(params: {
  depositAmount: number;
  wantsBonus: boolean;
  bonusPercent: number;
  turnoverMultiplier: number;
  alreadyUsed: boolean;
}): BonusTurnoverCalc {
  const safeDeposit = Number.isFinite(params.depositAmount) ? Math.max(0, Math.round(params.depositAmount)) : 0;
  const safePct = Number.isFinite(params.bonusPercent) ? Math.max(0, Math.min(200, params.bonusPercent)) : 0;
  const safeMult = Number.isFinite(params.turnoverMultiplier) ? Math.max(0, Math.min(50, params.turnoverMultiplier)) : 0;

  // Normal deposit always requires 1x turnover of the deposited amount.
  if (!params.wantsBonus || params.alreadyUsed || safeDeposit <= 0 || safePct <= 0) {
    return {
      bonusAmount: 0,
      totalCredit: safeDeposit,
      turnoverAdded: safeDeposit,
      bonusPercentApplied: 0,
    };
  }

  const bonusAmount = Math.round((safeDeposit * safePct) / 100);
  const turnoverAdded = safeDeposit + Math.round(bonusAmount * safeMult);
  return {
    bonusAmount,
    totalCredit: safeDeposit + bonusAmount,
    turnoverAdded,
    bonusPercentApplied: safePct,
  };
}

export interface TurnoverStatus {
  required: number;
  completed: number;
  remaining: number;
  progressPct: number;
  canWithdraw: boolean;
}

export function getTurnoverStatus(requiredRaw: number, completedRaw: number): TurnoverStatus {
  const required = Number.isFinite(requiredRaw) ? Math.max(0, Math.round(requiredRaw)) : 0;
  const completed = Number.isFinite(completedRaw) ? Math.max(0, Math.round(completedRaw)) : 0;
  const remaining = Math.max(0, required - completed);
  const progressPct = required <= 0 ? 100 : Math.min(100, Math.round((completed / required) * 100));
  return {
    required,
    completed,
    remaining,
    progressPct,
    canWithdraw: remaining === 0,
  };
}

export interface VipTierConfig {
  level: number;
  name: string;
  tierLabel: 'Bronze' | 'Silver' | 'Gold' | 'Diamond' | 'VIP';
  expRequired: number;
  levelUpBonus: number;
  monthlyReward: number;
  rebatePct: number;
  gradient: string;
}

export const VIP_TIERS: readonly VipTierConfig[] = [
  { level: 0, name: 'VIP0', tierLabel: 'Bronze', expRequired: 0, levelUpBonus: 0, monthlyReward: 0, rebatePct: 0.05, gradient: 'from-[#64748B] to-[#334155]' },
  { level: 1, name: 'VIP1', tierLabel: 'Silver', expRequired: 1000, levelUpBonus: 30, monthlyReward: 20, rebatePct: 0.1, gradient: 'from-[#94A3B8] to-[#475569]' },
  { level: 2, name: 'VIP2', tierLabel: 'Silver', expRequired: 3000, levelUpBonus: 68, monthlyReward: 40, rebatePct: 0.15, gradient: 'from-[#F59E0B] to-[#B45309]' },
  { level: 3, name: 'VIP3', tierLabel: 'Gold', expRequired: 8000, levelUpBonus: 120, monthlyReward: 75, rebatePct: 0.2, gradient: 'from-[#F97316] to-[#C2410C]' },
  { level: 4, name: 'VIP4', tierLabel: 'Gold', expRequired: 20000, levelUpBonus: 250, monthlyReward: 150, rebatePct: 0.25, gradient: 'from-[#10B981] to-[#047857]' },
  { level: 5, name: 'VIP5', tierLabel: 'Diamond', expRequired: 50000, levelUpBonus: 500, monthlyReward: 300, rebatePct: 0.35, gradient: 'from-[#06B6D4] to-[#0E7490]' },
  { level: 6, name: 'VIP6', tierLabel: 'Diamond', expRequired: 100000, levelUpBonus: 1000, monthlyReward: 600, rebatePct: 0.45, gradient: 'from-[#3B82F6] to-[#1D4ED8]' },
  { level: 7, name: 'VIP7', tierLabel: 'VIP', expRequired: 250000, levelUpBonus: 2200, monthlyReward: 1200, rebatePct: 0.6, gradient: 'from-[#8B5CF6] to-[#5B21B6]' },
  { level: 8, name: 'VIP8', tierLabel: 'VIP', expRequired: 500000, levelUpBonus: 4500, monthlyReward: 2500, rebatePct: 0.75, gradient: 'from-[#EC4899] to-[#9D174D]' },
  { level: 9, name: 'VIP9', tierLabel: 'VIP', expRequired: 1000000, levelUpBonus: 9000, monthlyReward: 5000, rebatePct: 0.9, gradient: 'from-[#EF4444] to-[#991B1B]' },
  { level: 10, name: 'VIP10', tierLabel: 'VIP', expRequired: 2000000, levelUpBonus: 18000, monthlyReward: 10000, rebatePct: 1.2, gradient: 'from-[#FDE047] via-[#F59E0B] to-[#92400E]' },
];

export interface VipProgressResult {
  exp: number;
  current: VipTierConfig;
  next: VipTierConfig | null;
  progressPct: number;
  remainingExp: number;
}

export function computeVipProgress(totalWagered: number): VipProgressResult {
  const exp = Number.isFinite(totalWagered) ? Math.max(0, Math.round(totalWagered)) : 0;
  let current = VIP_TIERS[0];
  for (const tier of VIP_TIERS) {
    if (exp >= tier.expRequired) current = tier;
  }
  const next = VIP_TIERS.find((t) => t.level === current.level + 1) ?? null;
  if (!next) {
    return { exp, current, next: null, progressPct: 100, remainingExp: 0 };
  }
  const span = Math.max(1, next.expRequired - current.expRequired);
  const done = Math.max(0, exp - current.expRequired);
  return {
    exp,
    current,
    next,
    progressPct: Math.min(100, Math.round((done / span) * 100)),
    remainingExp: Math.max(0, next.expRequired - exp),
  };
}

export type WalletChannelType = 'personal' | 'payment' | 'agent';

export interface WalletTypeInfo {
  type: WalletChannelType;
  labelBn: string;
  labelEn: string;
  actionBn: string;
  actionEn: string;
  instructionBn: string;
  instructionEn: string;
  trxLabelBn: string;
  trxLabelEn: string;
}

export function getWalletTypeInfo(
  methodName: string,
  channelType: WalletChannelType | string | undefined,
): WalletTypeInfo {
  const safeType: WalletChannelType =
    channelType === 'payment' || channelType === 'agent' ? channelType : 'personal';
  const upper = methodName.toUpperCase();

  if (safeType === 'payment') {
    return {
      type: 'payment',
      labelBn: 'পেমেন্ট নম্বর',
      labelEn: 'Payment (Merchant)',
      actionBn: 'পেমেন্ট',
      actionEn: 'Payment',
      instructionBn: `এটি একটি ${upper} পেমেন্ট (মার্চেন্ট) নম্বর — অবশ্যই পেমেন্ট (Payment) করবেন।`,
      instructionEn: `This is a ${upper} Payment (Merchant) number — please use Payment only.`,
      trxLabelBn: 'পেমেন্টের TrxID নাম্বারটি লিখুন',
      trxLabelEn: 'Enter Payment TrxID',
    };
  }

  if (safeType === 'agent') {
    return {
      type: 'agent',
      labelBn: 'এজেন্ট নম্বর',
      labelEn: 'Agent Number',
      actionBn: 'ক্যাশ আউট',
      actionEn: 'Cash Out',
      instructionBn: `এটি একটি ${upper} এজেন্ট নম্বর — অবশ্যই ক্যাশ আউট (Cash Out) করবেন।`,
      instructionEn: `This is a ${upper} Agent number — please use Cash Out only.`,
      trxLabelBn: 'ক্যাশ আউটের TrxID নাম্বারটি লিখুন',
      trxLabelEn: 'Enter Cash Out TrxID',
    };
  }

  return {
    type: 'personal',
    labelBn: 'পার্সোনাল নম্বর',
    labelEn: 'Personal Number',
    actionBn: 'সেন্ড মানি',
    actionEn: 'Send Money',
    instructionBn: `এটি একটি ${upper} পার্সোনাল নম্বর — অবশ্যই সেন্ড মানি (Send Money) করবেন।`,
    instructionEn: `This is a ${upper} Personal number — please use Send Money only.`,
    trxLabelBn: 'সেন্ড মানির TrxID নাম্বারটি লিখুন',
    trxLabelEn: 'Enter Send Money TrxID',
  };
}


