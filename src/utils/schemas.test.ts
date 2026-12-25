import test from 'node:test';
import assert from 'node:assert/strict';
import { validateLeagueStandings, validateMatch, validateMatches } from './schemas';
import { BASE_MATCHES, BASE_STANDINGS } from '../data/fixtures';

test('validateMatches accepts all bundled fixture matches', () => {
  const res = validateMatches(BASE_MATCHES);
  assert.equal(res.ok, true);
  assert.equal(res.issues.length, 0);
  assert.equal(res.data?.length, BASE_MATCHES.length);
});

test('validateMatch rejects invalid sport and negative scores', () => {
  const bad = {
    ...BASE_MATCHES[0],
    sport: 'roulette',
    home: { ...BASE_MATCHES[0].home, numericScore: -3 },
  };
  const res = validateMatch(bad, 'bad');
  assert.equal(res.ok, false);
  assert.ok(res.issues.some((i) => i.path === 'bad.sport'));
  assert.ok(res.issues.some((i) => i.path === 'bad.home.numericScore'));
});

test('validateMatch rejects invalid ISO timestamp', () => {
  const bad = {
    ...BASE_MATCHES[0],
    startTimeIso: 'not-a-date',
  };
  const res = validateMatch(bad);
  assert.equal(res.ok, false);
  assert.ok(res.issues.some((i) => i.path.endsWith('startTimeIso')));
});

test('validateLeagueStandings validates fixture standings and catches empty rows', () => {
  assert.equal(validateLeagueStandings(BASE_STANDINGS.epl).ok, true);
  assert.equal(validateLeagueStandings({ leagueId: 'x', sport: 'cricket', name: 'Test', rows: 'nope' }).ok, false);
});
