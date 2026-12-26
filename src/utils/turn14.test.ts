import assert from 'node:assert/strict';
import test from 'node:test';
import {
  evaluateReferralMilestones,
  hashTxPin,
  maskWalletNumber,
  MAX_BOUND_WALLETS,
  parseBoundWallets,
  REFERRAL_MILESTONES,
  serializeBoundWallets,
} from './referralAndWallet';

test('Referral milestones include 3/5/7 tiers and evaluate locked, claimable, claimed states accurately', () => {
  assert.deepEqual(
    REFERRAL_MILESTONES.slice(0, 3).map((m) => m.required),
    [3, 5, 7],
  );
  const res = evaluateReferralMilestones(5, ['ref_milestone_3']);
  assert.equal(res[0].status, 'claimed');
  assert.equal(res[1].status, 'claimable');
  assert.equal(res[2].status, 'locked');
  assert.equal(res[0].current, 5);
});

test('maskWalletNumber hides leading digits cleanly and preserves last 4 digits', () => {
  assert.equal(maskWalletNumber('01712344041'), '*******4041');
  assert.equal(maskWalletNumber('01911223344'), '*******3344');
  assert.equal(maskWalletNumber('4041'), '4041');
});

test('parseBoundWallets migrates legacy single wallet and caps at MAX_BOUND_WALLETS', () => {
  const legacy = parseBoundWallets(undefined, 'bKash', '01712344041');
  assert.equal(legacy.length, 1);
  assert.equal(legacy[0].method, 'bKash');
  assert.equal(legacy[0].number, '01712344041');

  const many = Array.from({ length: 15 }, (_, i) => ({
    id: `w_${i}`,
    method: 'Nagad',
    number: `017100000${String(i).padStart(2, '0')}`,
    addedAtIso: '2026-03-11T10:00:00.000Z',
  }));
  const parsed = parseBoundWallets(serializeBoundWallets(many));
  assert.equal(parsed.length, MAX_BOUND_WALLETS);
});

test('hashTxPin produces deterministic salted hex digest and rejects mismatched PINs', async () => {
  const h1 = await hashTxPin('4829', 'uid_alpha');
  const h2 = await hashTxPin('4829', 'uid_alpha');
  const h3 = await hashTxPin('4829', 'uid_beta');
  const h4 = await hashTxPin('1234', 'uid_alpha');
  assert.equal(h1, h2);
  assert.notEqual(h1, h3);
  assert.notEqual(h1, h4);
  assert.ok(h1.length >= 16);
});
