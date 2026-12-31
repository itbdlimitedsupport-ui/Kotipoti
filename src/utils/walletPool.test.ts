import assert from 'node:assert/strict';
import test from 'node:test';
import {
  parseWalletNumberPool,
  pickRotatingWalletNumber,
  sanitizeWalletPoolString,
} from './walletPool.ts';

test('parseWalletNumberPool splits newline/comma numbers and deduplicates', () => {
  const pool = parseWalletNumberPool(
    '01700-000000',
    '01711-111111\n01722-222222, 01711111111; 01733-333333',
  );
  assert.deepEqual(pool, ['01711-111111', '01722-222222', '01733-333333']);
});

test('parseWalletNumberPool falls back to primary number when pool is empty', () => {
  assert.deepEqual(parseWalletNumberPool('01800-555666', ''), ['01800-555666']);
  assert.deepEqual(parseWalletNumberPool('01800-555666', '  \n , '), ['01800-555666']);
});

test('pickRotatingWalletNumber selects different slots across rng values', () => {
  const pool = ['01701-000001', '01702-000002', '01703-000003', '01704-000004'];
  assert.deepEqual(pickRotatingWalletNumber(pool, '', () => 0.0), {
    number: '01701-000001',
    slotIndex: 0,
    totalSlots: 4,
  });
  assert.deepEqual(pickRotatingWalletNumber(pool, '', () => 0.55), {
    number: '01703-000003',
    slotIndex: 2,
    totalSlots: 4,
  });
  assert.deepEqual(pickRotatingWalletNumber(pool, '', () => 0.99), {
    number: '01704-000004',
    slotIndex: 3,
    totalSlots: 4,
  });
});

test('sanitizeWalletPoolString normalizes separator format cleanly', () => {
  assert.equal(
    sanitizeWalletPoolString('01711-111111, 01722-222222\n01711-111111'),
    '01711-111111\n01722-222222',
  );
});
