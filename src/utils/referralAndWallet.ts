/**
 * Pure helpers for Referral Commission Milestones (3/5/7/12/20/50),
 * multi E-wallet binding management, and transaction PIN hashing.
 */

export interface ReferralMilestone {
  id: string;
  rewardId: string;
  required: number;
  amount: number;
  medalColor: 'red' | 'green' | 'blue' | 'purple' | 'cyan' | 'amber';
}

export const REFERRAL_MILESTONES: ReferralMilestone[] = [
  { id: 'm3', rewardId: 'ref_milestone_3', required: 3, amount: 38, medalColor: 'red' },
  { id: 'm5', rewardId: 'ref_milestone_5', required: 5, amount: 58, medalColor: 'amber' },
  { id: 'm7', rewardId: 'ref_milestone_7', required: 7, amount: 88, medalColor: 'green' },
  { id: 'm12', rewardId: 'ref_milestone_12', required: 12, amount: 138, medalColor: 'blue' },
  { id: 'm20', rewardId: 'ref_milestone_20', required: 20, amount: 208, medalColor: 'purple' },
  { id: 'm50', rewardId: 'ref_milestone_50', required: 50, amount: 508, medalColor: 'cyan' },
];

export type MilestoneState = 'locked' | 'claimable' | 'claimed';

export interface EvaluatedMilestone extends ReferralMilestone {
  current: number;
  status: MilestoneState;
}

export function evaluateReferralMilestones(
  eligibleCount: number,
  claimedRewardIds: string[],
): EvaluatedMilestone[] {
  const safeCount = Math.max(0, Math.floor(Number.isFinite(eligibleCount) ? eligibleCount : 0));
  const claimedSet = new Set(claimedRewardIds);
  return REFERRAL_MILESTONES.map((m) => {
    let status: MilestoneState = 'locked';
    if (claimedSet.has(m.rewardId)) {
      status = 'claimed';
    } else if (safeCount >= m.required) {
      status = 'claimable';
    }
    return {
      ...m,
      current: safeCount,
      status,
    };
  });
}

export interface BoundWalletItem {
  id: string;
  method: string;
  number: string;
  addedAtIso: string;
}

export const MAX_BOUND_WALLETS = 10;

export function maskWalletNumber(raw: string): string {
  const clean = raw.replace(/\s+/g, '');
  if (clean.length <= 4) return clean || '****';
  const tail = clean.slice(-4);
  const stars = '*'.repeat(Math.min(7, Math.max(4, clean.length - 4)));
  return `${stars}${tail}`;
}

/**
 * Formats withdrawal phone/account numbers for history privacy,
 * e.g. "01314123436" -> "01314×××××36".
 */
export function maskWithdrawHistoryNumber(raw: string): string {
  const stripped = raw.replace(/[\s\-()]/g, '');
  if (!stripped) return '×××××';
  let normalized = stripped;
  if (normalized.startsWith('+880')) {
    normalized = `0${normalized.slice(4)}`;
  } else if (normalized.startsWith('880') && normalized.length >= 13) {
    normalized = `0${normalized.slice(3)}`;
  }
  if (normalized.length <= 4) return normalized;
  if (normalized.length <= 7) {
    return `${normalized.slice(0, 2)}×××${normalized.slice(-1)}`;
  }
  const head = normalized.slice(0, 5);
  const tail = normalized.slice(-2);
  const maskLen = Math.max(5, normalized.length - 7);
  return `${head}${'×'.repeat(maskLen)}${tail}`;
}

export function parseBoundWallets(
  json?: string,
  legacyMethod?: string,
  legacyNumber?: string,
): BoundWalletItem[] {
  let list: BoundWalletItem[] = [];
  if (json && json.trim()) {
    try {
      const parsed = JSON.parse(json) as unknown;
      if (Array.isArray(parsed)) {
        list = parsed
          .filter(
            (x): x is BoundWalletItem =>
              Boolean(x) &&
              typeof x === 'object' &&
              typeof (x as BoundWalletItem).method === 'string' &&
              typeof (x as BoundWalletItem).number === 'string' &&
              (x as BoundWalletItem).number.trim().length >= 6,
          )
          .map((x, idx) => ({
            id: typeof x.id === 'string' && x.id ? x.id : `w_${idx}_${x.number.slice(-4)}`,
            method: x.method.slice(0, 40),
            number: x.number.trim().slice(0, 32),
            addedAtIso:
              typeof x.addedAtIso === 'string' && x.addedAtIso
                ? x.addedAtIso
                : new Date().toISOString(),
          }))
          .slice(0, MAX_BOUND_WALLETS);
      }
    } catch {
      list = [];
    }
  }

  if (list.length === 0 && legacyNumber && legacyNumber.trim().length >= 6) {
    list = [
      {
        id: `w_legacy_${legacyNumber.trim().slice(-4)}`,
        method: (legacyMethod || 'bKash').slice(0, 40),
        number: legacyNumber.trim().slice(0, 32),
        addedAtIso: new Date().toISOString(),
      },
    ];
  }

  return list;
}

export function serializeBoundWallets(list: BoundWalletItem[]): string {
  return JSON.stringify(list.slice(0, MAX_BOUND_WALLETS));
}

export function formatWalletTimestamp(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

/**
 * Lightweight browser-and-Node compatible SHA-256 hex digest using Web Crypto when available,
 * with a deterministic non-reversible mixing fallback strictly for synchronous test environments.
 */
export async function hashTxPin(pin: string, uidSalt: string): Promise<string> {
  const payload = `ktp_txpin_v1:${uidSalt}:${pin.trim()}`;
  if (typeof globalThis.crypto !== 'undefined' && globalThis.crypto.subtle) {
    const data = new TextEncoder().encode(payload);
    const digest = await globalThis.crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  // Safe deterministic fallback if subtle crypto is unavailable
  let h1 = 0xdeadbeef ^ payload.length;
  let h2 = 0x41c6ce57 ^ payload.length;
  for (let i = 0; i < payload.length; i++) {
    const ch = payload.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  return `${(h1 >>> 0).toString(16).padStart(8, '0')}${(h2 >>> 0).toString(16).padStart(8, '0')}`;
}
