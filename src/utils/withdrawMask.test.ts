import assert from 'node:assert/strict';
import test from 'node:test';
import { maskWithdrawHistoryNumber } from './referralAndWallet.ts';

test('maskWithdrawHistoryNumber masks 11-digit BD numbers in 01314×××××36 format', () => {
  assert.equal(maskWithdrawHistoryNumber('01314123436'), '01314×××××36');
  assert.equal(maskWithdrawHistoryNumber('01712345678'), '01712×××××78');
  assert.equal(maskWithdrawHistoryNumber('01911-223-344'), '01911×××××44');
});

test('maskWithdrawHistoryNumber normalizes +880 and 880 prefixes cleanly', () => {
  assert.equal(maskWithdrawHistoryNumber('+8801314123436'), '01314×××××36');
  assert.equal(maskWithdrawHistoryNumber('8801812345699'), '01812×××××99');
});

test('maskWithdrawHistoryNumber handles longer, short, and empty account strings', () => {
  assert.equal(maskWithdrawHistoryNumber('0131412345678'), '01314××××××78');
  assert.equal(maskWithdrawHistoryNumber('123456'), '12×××6');
  assert.equal(maskWithdrawHistoryNumber('4041'), '4041');
  assert.equal(maskWithdrawHistoryNumber(''), '×××××');
});
