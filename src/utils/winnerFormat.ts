/**
 * Pure formatting helpers for Latest Winners feed and Security Center scoring.
 */

export function maskWinnerName(raw: string): string {
  const clean = raw.trim();
  if (!clean) return '****000';
  if (clean.length <= 3) return `***${clean.slice(-1)}`;
  const tail = clean.slice(-3);
  const stars = '*'.repeat(Math.min(8, Math.max(4, clean.length - 2)));
  return `${stars}${tail}`;
}

export interface SecurityCheckInput {
  hasDisplayName: boolean;
  hasPhoneOrEmail: boolean;
  hasCryptoWallet: boolean;
  hasEWallet: boolean;
  hasPasswordAuth: boolean;
  hasTxPin: boolean;
}

export function computeSecurityCenterScore(input: SecurityCheckInput): {
  pct: number;
  bolts: number;
  levelBn: 'দুর্বল' | 'মধ্যম' | 'উচ্চ';
} {
  let pct = 20;
  if (input.hasDisplayName) pct += 15;
  if (input.hasPhoneOrEmail) pct += 15;
  if (input.hasEWallet) pct += 15;
  if (input.hasPasswordAuth) pct += 15;
  if (input.hasTxPin) pct += 10;
  if (input.hasCryptoWallet) pct += 10;
  const clamped = Math.min(100, Math.max(10, pct));
  const bolts = Math.min(5, Math.max(1, Math.round(clamped / 20)));
  const levelBn = clamped >= 85 ? 'উচ্চ' : clamped >= 55 ? 'মধ্যম' : 'দুর্বল';
  return { pct: clamped, bolts, levelBn };
}

export function generateCaptchaCode(length = 5): string {
  const digits = '0123456789';
  let out = '';
  for (let i = 0; i < length; i++) {
    const idx = Math.floor(Math.random() * digits.length);
    out += digits[idx];
  }
  return out;
}
