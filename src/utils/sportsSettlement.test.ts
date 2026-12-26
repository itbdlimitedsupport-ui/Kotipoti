import test from 'node:test';
import assert from 'node:assert/strict';
import {
  parseSportsSelection,
  resolveSportsBetSettlement,
  type SettleableMatch,
} from './sportsSettlement';

const yesNoMatch: SettleableMatch = {
  id: 'm1',
  homeTeam: 'হ্যা',
  awayTeam: 'না',
  homeMultiplier: 1.85,
  drawMultiplier: 0,
  awayMultiplier: 2.05,
  status: 'settled',
  winner: 'away',
  marketsJson: '',
};

test('parses Bengali sports pick with locked multiplier', () => {
  const parsed = parseSportsSelection('হ্যা vs না · ম্যাচ বিজয়ী (না · 2.05x)');
  assert.ok(parsed);
  assert.equal(parsed.matchPart, 'হ্যা vs না');
  assert.equal(parsed.marketTitle, 'ম্যাচ বিজয়ী');
  assert.equal(parsed.pickedLabel, 'না');
  assert.equal(parsed.lockedMultiplier, 2.05);
});

test('settles winning and losing bets from screenshot match accurately', () => {
  const winBet = resolveSportsBetSettlement(
    {
      id: 'b1',
      gameId: 'sports-pick',
      selection: 'হ্যা vs না · ম্যাচ বিজয়ী (না · 2.05x)',
      stake: 100,
      status: 'pending',
    },
    yesNoMatch,
  );
  assert.ok(winBet);
  assert.equal(winBet.won, true);
  assert.equal(winBet.status, 'won');
  assert.equal(winBet.payout, 205);

  const loseBet = resolveSportsBetSettlement(
    {
      id: 'b2',
      gameId: 'sports-pick',
      selection: 'হ্যা vs না · ম্যাচ বিজয়ী (হ্যা · 1.85x)',
      stake: 50,
      status: 'pending',
    },
    yesNoMatch,
  );
  assert.ok(loseBet);
  assert.equal(loseBet.won, false);
  assert.equal(loseBet.status, 'lost');
  assert.equal(loseBet.payout, 0);
});

test('handles Draw alias between saved (Draw) and settled draw', () => {
  const drawMatch: SettleableMatch = {
    id: 'm2',
    homeTeam: 'Brazil',
    awayTeam: 'Argentina',
    homeMultiplier: 2.1,
    drawMultiplier: 3.2,
    awayMultiplier: 2.9,
    status: 'settled',
    winner: 'draw',
  };
  const res = resolveSportsBetSettlement(
    {
      id: 'b3',
      gameId: 'sports-pick',
      selection: 'Brazil vs Argentina · ম্যাচ বিজয়ী (Draw · 3.20x)',
      stake: 100,
      status: 'pending',
    },
    drawMatch,
  );
  assert.ok(res);
  assert.equal(res.won, true);
  assert.equal(res.payout, 320);
});

test('settles custom market winnerOptionId bets', () => {
  const matchWithMarket: SettleableMatch = {
    id: 'm3',
    homeTeam: 'BD',
    awayTeam: 'IND',
    homeMultiplier: 2.4,
    drawMultiplier: 0,
    awayMultiplier: 1.55,
    status: 'open',
    winner: '',
    marketsJson: JSON.stringify([
      {
        id: 'mk1',
        title: '১ম ওভার রান',
        options: [
          { id: 'op1', label: 'ওভার 6.5', odds: 1.9 },
          { id: 'op2', label: 'আন্ডার 6.5', odds: 1.9 },
        ],
        winnerOptionId: 'op1',
      },
    ]),
  };
  const res = resolveSportsBetSettlement(
    {
      id: 'b4',
      gameId: 'sports-pick',
      selection: 'BD vs IND · ১ম ওভার রান (ওভার 6.5 · 1.90x)',
      stake: 100,
      status: 'pending',
    },
    matchWithMarket,
  );
  assert.ok(res);
  assert.equal(res.won, true);
  assert.equal(res.payout, 190);
});

test('never re-settles already settled bets or unrelated matches', () => {
  assert.equal(
    resolveSportsBetSettlement(
      {
        id: 'b5',
        gameId: 'sports-pick',
        selection: 'হ্যা vs না · ম্যাচ বিজয়ী (না · 2.05x)',
        stake: 100,
        status: 'won',
      },
      yesNoMatch,
    ),
    null,
  );
  assert.equal(
    resolveSportsBetSettlement(
      {
        id: 'b6',
        gameId: 'sports-pick',
        selection: 'Other A vs Other B · ম্যাচ বিজয়ী (Other A · 2.00x)',
        stake: 100,
        status: 'pending',
      },
      yesNoMatch,
    ),
    null,
  );
});
