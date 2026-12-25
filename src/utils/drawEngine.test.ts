import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createMulberry32,
  drawNumbersFromRange,
  drawRaffleWinners,
  parseParticipantList,
  runUniformitySimulation,
  uniformInt,
} from './drawEngine';

test('seeded PRNG produces deterministic identical draw sequences', () => {
  const first = drawNumbersFromRange({
    min: 1,
    max: 49,
    count: 6,
    includeBonus: true,
    algorithm: 'seeded-prng',
    seed: 'matchday-2026',
  });
  const second = drawNumbersFromRange({
    min: 1,
    max: 49,
    count: 6,
    includeBonus: true,
    algorithm: 'seeded-prng',
    seed: 'matchday-2026',
  });
  assert.deepEqual(first.values, second.values);
  assert.equal(first.bonus, second.bonus);
  assert.equal(new Set([...first.values, first.bonus]).size, 7);
});

test('drawn numbers stay within bounds and sorted ascending', () => {
  const res = drawNumbersFromRange({
    min: 1,
    max: 35,
    count: 5,
    algorithm: 'csprng',
  });
  assert.equal(res.values.length, 5);
  assert.equal(new Set(res.values).size, 5);
  for (let i = 0; i < res.values.length; i++) {
    assert.ok(res.values[i] >= 1 && res.values[i] <= 35);
    if (i > 0) assert.ok(res.values[i] > res.values[i - 1]);
  }
});

test('uniformInt performs rejection sampling when value exceeds unbiased limit', () => {
  const sequence = [0xffffffff, 0xfffffffe, 7];
  let idx = 0;
  const mockRng = () => sequence[idx++];
  const res = uniformInt(10, mockRng);
  assert.equal(res.value, 7);
  assert.equal(res.retries, 2);
});

test('parseParticipantList deduplicates case-insensitively and raffle selects unique winners', () => {
  const list = parseParticipantList('Nadia, Rafiq\nKarim, nadia\n  Tariq  ');
  assert.deepEqual(list, ['Nadia', 'Rafiq', 'Karim', 'Tariq']);

  const draw = drawRaffleWinners({
    participants: list,
    winnerCount: 2,
    algorithm: 'seeded-prng',
    seed: 'community-night',
  });
  assert.equal(draw.winners.length, 2);
  assert.equal(new Set(draw.winners).size, 2);
});

test('uniformity simulation returns expected total sample count', () => {
  const sim = runUniformitySimulation(1000, 10, 'seeded-prng', 'check-1');
  const sum = sim.bins.reduce((acc, b) => acc + b.count, 0);
  assert.equal(sum, 1000);
  assert.equal(sim.bins.length, 10);
  assert.ok(createMulberry32('abc')() >= 0);
});
