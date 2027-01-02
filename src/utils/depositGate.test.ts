import assert from 'node:assert/strict';
import test from 'node:test';
import {
  checkGameEntryEligibility,
  computeApprovedDepositedTotal,
  hasPendingDeposit,
  MIN_GAME_ENTRY_DEPOSIT,
} from './depositGate.ts';

test('computeApprovedDepositedTotal ignores pending/rejected deposits and avoids double-counting', () => {
  const total = computeApprovedDepositedTotal({
    walletRequests: [
      { requestType: 'deposit', amount: 50, status: 'approved' },
      { requestType: 'deposit', amount: 200, status: 'pending' },
      { requestType: 'deposit', amount: 500, status: 'rejected' },
      { requestType: 'withdraw', amount: 300, status: 'approved' },
    ],
    transactions: [
      { txType: 'deposit', amount: 50, status: 'completed' },
      { txType: 'reward_claim', amount: 188, status: 'completed' },
    ],
  });
  assert.equal(total, 50);
});

test('checkGameEntryEligibility blocks users under 100 and allows >= 100 or admins', () => {
  assert.equal(MIN_GAME_ENTRY_DEPOSIT, 100);

  const blocked = checkGameEntryEligibility({
    isAdmin: false,
    totalApprovedDeposited: 60,
  });
  assert.equal(blocked.allowed, false);
  assert.equal(blocked.remaining, 40);

  const allowed = checkGameEntryEligibility({
    isAdmin: false,
    totalApprovedDeposited: 100,
  });
  assert.equal(allowed.allowed, true);
  assert.equal(allowed.remaining, 0);

  const adminOk = checkGameEntryEligibility({
    isAdmin: true,
    totalApprovedDeposited: 0,
  });
  assert.equal(adminOk.allowed, true);
});

test('hasPendingDeposit detects pending deposit requests', () => {
  assert.equal(
    hasPendingDeposit([{ requestType: 'deposit', amount: 100, status: 'pending' }]),
    true,
  );
  assert.equal(
    hasPendingDeposit([{ requestType: 'deposit', amount: 100, status: 'approved' }]),
    false,
  );
});
