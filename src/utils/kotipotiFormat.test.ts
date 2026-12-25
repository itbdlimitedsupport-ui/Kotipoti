import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateBonusAndTurnover,
  computeVipProgress,
  formatBdt,
  generateReferralCode,
  getTurnoverStatus,
  getWalletTypeInfo,
  sanitizeDemoAmount,
  validateBdPhone,
} from './kotipotiFormat';

test('formatBdt formats Indian/Bangladeshi grouped currency correctly', () => {
  assert.equal(formatBdt(528340), '৳ 5,28,340.00');
  assert.equal(formatBdt(1250, false), '৳ 1,250');
  assert.equal(formatBdt(-50), '৳ 0.00');
});

test('generateReferralCode produces deterministic alphanumeric code', () => {
  const a = generateReferralCode('Rahim Ahmed');
  const b = generateReferralCode('Rahim Ahmed');
  assert.equal(a, b);
  assert.match(a, /^[a-z0-9]{5,10}$/);
});

test('validateBdPhone accepts 10/11/13-digit BD numbers and rejects invalid ones', () => {
  assert.equal(validateBdPhone('01712345678').valid, true);
  assert.equal(validateBdPhone('1712345678').normalized, '+8801712345678');
  assert.equal(validateBdPhone('8801812345678').valid, true);
  assert.equal(validateBdPhone('12345').valid, false);
});

test('sanitizeDemoAmount clamps and sanitizes currency input', () => {
  assert.equal(sanitizeDemoAmount('2,500'), 2500);
  assert.equal(sanitizeDemoAmount('9999999'), 100000);
  assert.equal(sanitizeDemoAmount('abc'), 0);
});

test('calculateBonusAndTurnover applies 1x deposit turnover plus bonus turnover', () => {
  const optedIn = calculateBonusAndTurnover({
    depositAmount: 1000,
    wantsBonus: true,
    bonusPercent: 68,
    turnoverMultiplier: 10,
    alreadyUsed: false,
  });
  assert.equal(optedIn.bonusAmount, 680);
  assert.equal(optedIn.totalCredit, 1680);
  assert.equal(optedIn.turnoverAdded, 7800);

  const hundredBonus = calculateBonusAndTurnover({
    depositAmount: 100,
    wantsBonus: true,
    bonusPercent: 100,
    turnoverMultiplier: 10,
    alreadyUsed: false,
  });
  assert.equal(hundredBonus.bonusAmount, 100);
  assert.equal(hundredBonus.turnoverAdded, 1100);

  const optedOut = calculateBonusAndTurnover({
    depositAmount: 1000,
    wantsBonus: false,
    bonusPercent: 68,
    turnoverMultiplier: 10,
    alreadyUsed: false,
  });
  assert.equal(optedOut.bonusAmount, 0);
  assert.equal(optedOut.totalCredit, 1000);
  assert.equal(optedOut.turnoverAdded, 1000);

  const alreadyUsed = calculateBonusAndTurnover({
    depositAmount: 1000,
    wantsBonus: true,
    bonusPercent: 68,
    turnoverMultiplier: 10,
    alreadyUsed: true,
  });
  assert.equal(alreadyUsed.bonusAmount, 0);
  assert.equal(alreadyUsed.turnoverAdded, 1000);
});

test('computeVipProgress calculates tier level and progress accurately', () => {
  const v0 = computeVipProgress(500);
  assert.equal(v0.current.level, 0);
  assert.equal(v0.next?.level, 1);
  assert.equal(v0.progressPct, 50);

  const v1 = computeVipProgress(2000);
  assert.equal(v1.current.level, 1);
  assert.equal(v1.next?.level, 2);
  assert.equal(v1.progressPct, 50);

  const vMax = computeVipProgress(2500000);
  assert.equal(vMax.current.level, 10);
  assert.equal(vMax.next, null);
  assert.equal(vMax.progressPct, 100);
});

test('getTurnoverStatus computes remaining requirement and withdraw eligibility', () => {
  const locked = getTurnoverStatus(1000, 350);
  assert.equal(locked.remaining, 650);
  assert.equal(locked.progressPct, 35);
  assert.equal(locked.canWithdraw, false);

  const unlocked = getTurnoverStatus(1000, 1200);
  assert.equal(unlocked.remaining, 0);
  assert.equal(unlocked.progressPct, 100);
  assert.equal(unlocked.canWithdraw, true);

  const none = getTurnoverStatus(0, 0);
  assert.equal(none.canWithdraw, true);
  assert.equal(none.progressPct, 100);
});

test('getWalletTypeInfo returns Send Money for personal, Payment for payment, Cash Out for agent', () => {
  const personal = getWalletTypeInfo('bKash', 'personal');
  assert.equal(personal.type, 'personal');
  assert.match(personal.instructionBn, /সেন্ড মানি/);
  assert.match(personal.trxLabelBn, /সেন্ড মানি/);

  const payment = getWalletTypeInfo('Nagad', 'payment');
  assert.equal(payment.type, 'payment');
  assert.match(payment.instructionBn, /পেমেন্ট/);
  assert.match(payment.trxLabelBn, /পেমেন্ট/);

  const agent = getWalletTypeInfo('bKash', 'agent');
  assert.equal(agent.type, 'agent');
  assert.match(agent.instructionBn, /ক্যাশ আউট/);
});
