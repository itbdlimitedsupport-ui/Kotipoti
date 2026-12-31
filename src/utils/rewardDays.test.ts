import assert from 'node:assert/strict';
import test from 'node:test';
import {
  computeActivityScaledRewardAmount,
  formatRewardCountdown,
  getRewardDayStatuses,
  getVisibleRewardDays,
} from './sportsAdminMarkets.ts';

test('formatRewardCountdown formats days and zero-padded HH:MM:SS accurately', () => {
  const ms = ((9 * 24 + 22) * 3600 + 3 * 60 + 51) * 1000;
  const out = formatRewardCountdown(ms);
  assert.equal(out.days, 9);
  assert.equal(out.hhMmSs, '22:03:51');
  assert.equal(formatRewardCountdown(-5000).hhMmSs, '00:00:00');
});

test('getRewardDayStatuses unlocks the exact scheduled date and blocks duplicate claims', () => {
  const onDay8 = new Date(2027, 0, 8, 12, 0, 0);
  const statuses = getRewardDayStatuses([], onDay8);
  const day8 = statuses.find((s) => s.day === 8)!;
  const day18 = statuses.find((s) => s.day === 18)!;
  const day28 = statuses.find((s) => s.day === 28)!;

  assert.equal(day8.status, 'claimable');
  assert.equal(day8.targetDateDisplay, '2027.01.08');
  assert.equal(day8.msRemaining, 0);
  assert.equal(day18.status, 'upcoming');
  assert.equal(day18.targetDateDisplay, '2027.01.18');
  assert.equal(day28.status, 'upcoming');

  const claimedStatuses = getRewardDayStatuses([day8.rewardId], onDay8);
  assert.equal(claimedStatuses.find((s) => s.day === 8)!.status, 'claimed');
});

test('getRewardDayStatuses rolls passed dates forward to next month for countdown', () => {
  const onDay29 = new Date(2026, 11, 29, 0, 38, 0); // Dec 29, 2026
  const statuses = getRewardDayStatuses([], onDay29);
  const day8 = statuses.find((s) => s.day === 8)!;
  const day18 = statuses.find((s) => s.day === 18)!;

  assert.equal(day8.status, 'passed');
  assert.equal(day8.targetDateDisplay, '2027.01.08');
  assert.ok(day8.msRemaining > 0);
  assert.equal(day18.targetDateDisplay, '2027.01.18');
  assert.ok(day18.msRemaining > day8.msRemaining);
});

test('computeActivityScaledRewardAmount scales bonus up with higher monthly gameplay', () => {
  const low = computeActivityScaledRewardAmount(88, 100);
  const mid = computeActivityScaledRewardAmount(88, 3500);
  const high = computeActivityScaledRewardAmount(88, 50000);
  assert.equal(low.amount, 44);
  assert.equal(mid.amount, 154);
  assert.equal(high.amount, 352);
  assert.ok(high.amount > mid.amount && mid.amount > low.amount);
});

test('getVisibleRewardDays shows only the scheduled date reward or single soonest upcoming card', () => {
  const onDay18 = getRewardDayStatuses([], new Date(2027, 0, 18, 10, 0, 0));
  const vis18 = getVisibleRewardDays(onDay18);
  assert.equal(vis18.length, 1);
  assert.equal(vis18[0].day, 18);

  const onDay30 = getRewardDayStatuses([], new Date(2026, 11, 30, 10, 0, 0));
  const vis30 = getVisibleRewardDays(onDay30);
  assert.equal(vis30.length, 1);
  assert.equal(vis30[0].targetDateDisplay, '2027.01.08');
});
