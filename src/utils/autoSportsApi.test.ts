import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getTodayDateKey,
  mapEspnSoccerEventToMatch,
  mapTheSportsDbEventToMatch,
  mergeAutoSportsMatches,
} from './autoSportsApi.ts';

test('getTodayDateKey formats YYYY-MM-DD', () => {
  assert.equal(getTodayDateKey(new Date(2026, 11, 30)), '2026-12-30');
});

test('mapTheSportsDbEventToMatch parses live cricket fixture and finished football result', () => {
  const cricket = mapTheSportsDbEventToMatch(
    {
      idEvent: '2620653',
      strLeague: 'Big Bash League',
      strHomeTeam: 'Perth Scorchers',
      strAwayTeam: 'Sydney Thunder',
      strTimestamp: '2026-12-30T08:15:00',
      strStatus: 'Not Started',
      intHomeScore: null,
      intAwayScore: null,
    },
    'cricket',
  );
  assert.ok(cricket);
  assert.equal(cricket.sport, 'cricket');
  assert.equal(cricket.status, 'open');
  assert.equal(cricket.drawMultiplier, 0);

  const football = mapTheSportsDbEventToMatch(
    {
      idEvent: '999',
      strLeague: 'Premier League',
      strHomeTeam: 'Arsenal',
      strAwayTeam: 'Chelsea',
      strStatus: 'Match Finished',
      intHomeScore: '3',
      intAwayScore: '1',
    },
    'football',
  );
  assert.ok(football);
  assert.equal(football.status, 'settled');
  assert.equal(football.winner, 'home');
  assert.equal(football.liveScore, '3 - 1');
});

test('mapEspnSoccerEventToMatch resolves live and settled scores cleanly', () => {
  const m = mapEspnSoccerEventToMatch({
    id: '401878730',
    date: '2026-12-30T19:30Z',
    status: { type: { completed: true, state: 'post', shortDetail: 'FT' } },
    competitions: [
      {
        competitors: [
          { homeAway: 'home', score: '2', team: { shortDisplayName: 'Coventry' } },
          { homeAway: 'away', score: '2', team: { shortDisplayName: 'Brentford' } },
        ],
      },
    ],
  });
  assert.ok(m);
  assert.equal(m.status, 'settled');
  assert.equal(m.winner, 'draw');
  assert.equal(m.liveScore, '2 - 2');
});

test('mergeAutoSportsMatches prioritizes admin matches and removes duplicates', () => {
  const admin = mapTheSportsDbEventToMatch(
    { idEvent: '1', strHomeTeam: 'Arsenal', strAwayTeam: 'Chelsea', strLeague: 'Custom' },
    'football',
  )!;
  const dup = mapTheSportsDbEventToMatch(
    { idEvent: '2', strHomeTeam: 'Arsenal', strAwayTeam: 'Chelsea', strLeague: 'Auto' },
    'football',
  )!;
  const extra = mapTheSportsDbEventToMatch(
    { idEvent: '3', strHomeTeam: 'Liverpool', strAwayTeam: 'Everton', strLeague: 'EPL' },
    'football',
  )!;
  const merged = mergeAutoSportsMatches([admin], [dup, extra]);
  assert.equal(merged.length, 2);
  assert.equal(merged[0].league, 'Custom');
  assert.equal(merged[1].homeTeam, 'Liverpool');
});
