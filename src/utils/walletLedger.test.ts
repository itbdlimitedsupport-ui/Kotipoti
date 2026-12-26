import test from 'node:test';
import assert from 'node:assert/strict';
import { computeWalletRequestSubmitDelta, computeWalletReviewDelta } from './walletLedger.ts';

test('withdraw request deducts immediately when balance is sufficient', () => {
  const res = computeWalletRequestSubmitDelta({
    requestType: 'withdraw',
    amount: 500,
    currentBalance: 1200,
  });
  assert.equal(res.ok, true);
  assert.equal(res.nextBalance, 700);
  assert.equal(res.deducted, 500);
});

test('withdraw request rejects when balance is insufficient', () => {
  const res = computeWalletRequestSubmitDelta({
    requestType: 'withdraw',
    amount: 500,
    currentBalance: 300,
  });
  assert.equal(res.ok, false);
  assert.equal(res.reason, 'insufficient_balance');
  assert.equal(res.nextBalance, 300);
  assert.equal(res.deducted, 0);
});

test('deposit request does not deduct on submit', () => {
  const res = computeWalletRequestSubmitDelta({
    requestType: 'deposit',
    amount: 1000,
    currentBalance: 200,
  });
  assert.equal(res.ok, true);
  assert.equal(res.nextBalance, 200);
  assert.equal(res.deducted, 0);
});

test('admin approving a pending withdraw does NOT double-deduct', () => {
  const res = computeWalletReviewDelta({
    requestType: 'withdraw',
    currentStatus: 'pending',
    decision: 'approved',
    amount: 500,
  });
  assert.equal(res.allowed, true);
  assert.equal(res.balanceDelta, 0);
  assert.equal(res.txType, 'withdraw_request');
  assert.equal(res.txStatus, 'completed');
  assert.equal(res.txIdPrefix, 'tx_wapp');
});

test('admin rejecting a pending withdraw refunds full amount', () => {
  const res = computeWalletReviewDelta({
    requestType: 'withdraw',
    currentStatus: 'pending',
    decision: 'rejected',
    amount: 500,
  });
  assert.equal(res.allowed, true);
  assert.equal(res.balanceDelta, 500);
  assert.equal(res.txType, 'admin_adjust');
  assert.equal(res.txStatus, 'completed');
  assert.equal(res.txAmount, 500);
  assert.equal(res.txIdPrefix, 'tx_wref');
});

test('admin reviewing an already processed request is blocked (no double-refund)', () => {
  const res = computeWalletReviewDelta({
    requestType: 'withdraw',
    currentStatus: 'rejected',
    decision: 'rejected',
    amount: 500,
  });
  assert.equal(res.allowed, false);
  assert.equal(res.reason, 'not_pending');
  assert.equal(res.balanceDelta, 0);
  assert.equal(res.shouldCreateTx, false);
});

test('admin approving a pending deposit credits amount + eligible first-time bonus', () => {
  const first = computeWalletReviewDelta({
    requestType: 'deposit',
    currentStatus: 'pending',
    decision: 'approved',
    amount: 1000,
    wantsBonus: true,
    bonusAmount: 200,
    turnoverAdded: 1200,
    hasUsedFirstDepositBonus: false,
  });
  assert.equal(first.allowed, true);
  assert.equal(first.balanceDelta, 1200);
  assert.equal(first.appliedBonus, 200);

  const repeat = computeWalletReviewDelta({
    requestType: 'deposit',
    currentStatus: 'pending',
    decision: 'approved',
    amount: 1000,
    wantsBonus: true,
    bonusAmount: 200,
    turnoverAdded: 1200,
    hasUsedFirstDepositBonus: true,
  });
  assert.equal(repeat.balanceDelta, 1000);
  assert.equal(repeat.appliedBonus, 0);
});
