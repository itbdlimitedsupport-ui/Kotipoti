import { useEffect, useMemo, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import {
  BRACKET_TEAMS,
  DEMO_LEADERBOARD,
  SETTLEMENT_FIXTURES,
} from '../data/fixtures';
import type { Match } from '../types/sports';
import {
  EMPTY_BRACKET,
  POINTS_EXACT_MARGIN_BONUS,
  POINTS_WINNER,
  buildLeaderboard,
  countBracketSelections,
  scoreSinglePick,
  selectFinalWinner,
  selectQfWinner,
  selectSfWinner,
  summarizePredictorPoints,
  type BracketState,
  type MatchPick,
  type PickSelection,
} from '../utils/predictor';

const PICKS_STORAGE_KEY = 'touchline_predictor_picks_v1';
const BRACKET_STORAGE_KEY = 'touchline_predictor_bracket_v1';

interface PredictorViewProps {
  matches: Match[];
  highlightedMatchId: string | null;
}

type PredictorTab = 'matchday' | 'bracket';

function loadPicks(): Record<string, MatchPick> {
  try {
    const raw = localStorage.getItem(PICKS_STORAGE_KEY);
    if (!raw) {
      // Seed one settled demo pick so leaderboard shows realistic scoring immediately
      return {
        'fb-avl-tot': {
          matchId: 'fb-avl-tot',
          selection: 'home',
          marginGuess: '2-0',
          updatedAtIso: new Date().toISOString(),
        },
      };
    }
    return JSON.parse(raw) as Record<string, MatchPick>;
  } catch {
    return {};
  }
}

function loadBracket(): BracketState {
  try {
    const raw = localStorage.getItem(BRACKET_STORAGE_KEY);
    if (!raw) return EMPTY_BRACKET;
    return JSON.parse(raw) as BracketState;
  } catch {
    return EMPTY_BRACKET;
  }
}

function getTeamById(id: string | null) {
  if (!id) return null;
  return BRACKET_TEAMS.find((t) => t.id === id) ?? null;
}

const FOOTBALL_MARGINS = ['1-0', '2-0', '2-1', '1-1', '3-1'];
const CRICKET_MARGINS = ['1-5 runs', '15+ runs', '1-3 wkts', '4+ wkts'];

export function PredictorView({ matches, highlightedMatchId }: PredictorViewProps) {
  const [tab, setTab] = useState<PredictorTab>('matchday');
  const [picks, setPicks] = useState<Record<string, MatchPick>>(loadPicks);
  const [bracket, setBracket] = useState<BracketState>(loadBracket);
  const [savedNote, setSavedNote] = useState<string | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(PICKS_STORAGE_KEY, JSON.stringify(picks));
    } catch {
      // ignore storage errors
    }
  }, [picks]);

  useEffect(() => {
    try {
      localStorage.setItem(BRACKET_STORAGE_KEY, JSON.stringify(bracket));
    } catch {
      // ignore storage errors
    }
  }, [bracket]);

  const predictorMatches = useMemo(() => {
    const openOrSettled = matches.filter(
      (m) => m.predictorOpen || m.status === 'final',
    );
    return openOrSettled.sort((a, b) => {
      if (a.status === 'upcoming' && b.status !== 'upcoming') return -1;
      if (a.status !== 'upcoming' && b.status === 'upcoming') return 1;
      return 0;
    });
  }, [matches]);

  const summary = useMemo(
    () => summarizePredictorPoints(picks, SETTLEMENT_FIXTURES),
    [picks],
  );

  const bracketCount = useMemo(() => countBracketSelections(bracket), [bracket]);
  const leaderboard = useMemo(
    () => buildLeaderboard(DEMO_LEADERBOARD, summary, bracketCount * 2),
    [summary, bracketCount],
  );

  const settlementById = useMemo(
    () => new Map(SETTLEMENT_FIXTURES.map((f) => [f.matchId, f])),
    [],
  );

  function flashSaved(text: string) {
    setSavedNote(text);
    window.setTimeout(() => {
      setSavedNote((prev) => (prev === text ? null : prev));
    }, 2400);
  }

  function handleSelectPick(match: Match, selection: PickSelection) {
    if (match.status === 'final') return;
    setPicks((prev) => ({
      ...prev,
      [match.id]: {
        matchId: match.id,
        selection,
        marginGuess: prev[match.id]?.marginGuess,
        updatedAtIso: new Date().toISOString(),
      },
    }));
    flashSaved(`Saved pick for ${match.home.shortName} vs ${match.away.shortName}`);
  }

  function handleSelectMargin(match: Match, marginGuess: string) {
    if (match.status === 'final') return;
    setPicks((prev) => {
      const existing = prev[match.id];
      if (!existing) return prev;
      return {
        ...prev,
        [match.id]: {
          ...existing,
          marginGuess: existing.marginGuess === marginGuess ? undefined : marginGuess,
          updatedAtIso: new Date().toISOString(),
        },
      };
    });
    flashSaved(`Updated margin guess for ${match.home.shortName} vs ${match.away.shortName}`);
  }

  function handleResetPicks() {
    setPicks({});
    setBracket(EMPTY_BRACKET);
    flashSaved('Cleared local picks and bracket');
  }

  // Quarterfinal pairings: [1v8, 4v5, 2v7, 3v6]
  const qfPairs = [
    [BRACKET_TEAMS[0], BRACKET_TEAMS[1]],
    [BRACKET_TEAMS[2], BRACKET_TEAMS[3]],
    [BRACKET_TEAMS[4], BRACKET_TEAMS[5]],
    [BRACKET_TEAMS[6], BRACKET_TEAMS[7]],
  ];

  const sfPairs = [
    [getTeamById(bracket.qf[0]), getTeamById(bracket.qf[1])],
    [getTeamById(bracket.qf[2]), getTeamById(bracket.qf[3])],
  ];

  const finalPair = [getTeamById(bracket.sf[0]), getTeamById(bracket.sf[1])];
  const champion = getTeamById(bracket.final);

  return (
    <div className="space-y-8">
      {/* Editorial Section Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-[#DFE3E8] pb-5 md:flex-row md:items-end">
        <div>
          <p className="text-xs text-[#687584]">
            Community Points Only · Zero Monetary Value · Stored Locally
          </p>
          <h1 className="mt-1 font-display text-3xl font-bold tracking-tight text-[#11161C] sm:text-4xl">
            Free-to-Play Predictor & Bracket
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm text-[#4E5B69]">
            Submit match outcome picks ({POINTS_WINNER} pts) with an optional margin guess (+
            {POINTS_EXACT_MARGIN_BONUS} pts), or complete the 8-team knockout bracket (+2 pts per
            picked round). Strictly non-monetary.
          </p>
        </div>

        <div className="flex items-center gap-3">
          {savedNote && (
            <span className="text-xs font-medium text-[#0F6B46]" role="status">
              {savedNote}
            </span>
          )}
          <button
            type="button"
            onClick={handleResetPicks}
            className="inline-flex min-h-[38px] items-center gap-1.5 whitespace-nowrap border border-[#DFE3E8] bg-white px-3.5 py-1.5 text-xs font-medium text-[#11161C] transition-colors hover:border-[#11161C]"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Reset All Picks
          </button>
        </div>
      </div>

      {/* Flat Summary Row */}
      <div className="grid grid-cols-2 divide-x divide-y divide-[#DFE3E8] border border-[#DFE3E8] bg-white sm:grid-cols-4 sm:divide-y-0">
        <div className="p-5">
          <p className="text-xs text-[#687584]">Community Points</p>
          <p className="mt-1 font-mono-num text-2xl font-semibold text-[#11161C]">
            {summary.totalPoints + bracketCount * 2}
          </p>
        </div>
        <div className="p-5">
          <p className="text-xs text-[#687584]">Settled Accuracy</p>
          <p className="mt-1 font-mono-num text-2xl font-semibold text-[#11161C]">
            {summary.accuracyPct}%
          </p>
        </div>
        <div className="p-5">
          <p className="text-xs text-[#687584]">Open Picks Saved</p>
          <p className="mt-1 font-mono-num text-2xl font-semibold text-[#11161C]">
            {summary.pendingCount}
          </p>
        </div>
        <div className="p-5">
          <p className="text-xs text-[#687584]">Bracket Progress</p>
          <p className="mt-1 font-mono-num text-2xl font-semibold text-[#11161C]">
            {bracketCount} / 7
          </p>
        </div>
      </div>

      {/* Workspace Mode Switch */}
      <div className="flex items-center gap-1 self-start bg-[#E9ECEF] p-1 w-fit">
        <button
          type="button"
          onClick={() => setTab('matchday')}
          className={`whitespace-nowrap px-4 py-2 text-xs font-semibold transition-colors ${
            tab === 'matchday'
              ? 'bg-white text-[#11161C]'
              : 'text-[#4E5B69] hover:text-[#11161C]'
          }`}
        >
          Matchday Picks
        </button>
        <button
          type="button"
          onClick={() => setTab('bracket')}
          className={`whitespace-nowrap px-4 py-2 text-xs font-semibold transition-colors ${
            tab === 'bracket'
              ? 'bg-white text-[#11161C]'
              : 'text-[#4E5B69] hover:text-[#11161C]'
          }`}
        >
          Knockout Bracket
        </button>
      </div>

      {/* Main Layout */}
      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
        <div className="lg:col-span-8">
          {tab === 'matchday' ? (
            <div className="divide-y divide-[#DFE3E8] border border-[#DFE3E8] bg-white">
              {predictorMatches.map((match) => {
                const userPick = picks[match.id];
                const settled = scoreSinglePick(userPick ?? { matchId: match.id, selection: 'home', updatedAtIso: '' }, settlementById.get(match.id));
                const isHighlighted = highlightedMatchId === match.id;
                const isFinal = match.status === 'final';
                const margins = match.sport === 'football' ? FOOTBALL_MARGINS : CRICKET_MARGINS;

                return (
                  <article
                    key={match.id}
                    className={`p-5 transition-colors sm:p-6 ${isHighlighted ? 'bg-[#EAF4EF]/45' : ''}`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#687584]">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`font-semibold ${
                            isFinal ? 'text-[#4E5B69]' : 'text-[#0F6B46]'
                          }`}
                        >
                          {isFinal ? 'Settled' : 'Open'}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="capitalize">{match.sport}</span>
                        <span aria-hidden="true">·</span>
                        <span>{match.competition}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono-num">{match.clockLabel}</span>
                      </div>

                      {userPick && isFinal && (
                        <span
                          className={`font-mono-num font-semibold ${
                            settled.points > 0 ? 'text-[#0F6B46]' : 'text-[#687584]'
                          }`}
                        >
                          {settled.outcome === 'exact'
                            ? `+${settled.points} pts (Exact)`
                            : settled.outcome === 'correct'
                              ? `+${settled.points} pts (Winner)`
                              : '0 pts'}
                        </span>
                      )}
                      {userPick && !isFinal && (
                        <span className="font-medium text-[#0F6B46]">Pick Saved</span>
                      )}
                    </div>

                    <div className="mt-3 flex flex-wrap items-baseline justify-between gap-3">
                      <h2 className="font-display text-2xl font-bold text-[#11161C]">
                        {match.home.name}{' '}
                        {isFinal && (
                          <span className="font-mono-num text-[#4E5B69]">
                            {match.home.score} — {match.away.score}
                          </span>
                        )}
                        {!isFinal && (
                          <span className="font-sans text-sm font-normal text-[#687584]">vs</span>
                        )}{' '}
                        {match.away.name}
                      </h2>
                      <span className="text-xs text-[#687584]">{match.venue}</span>
                    </div>

                    {/* Selection Buttons */}
                    <div
                      className={`mt-4 grid gap-2 ${
                        match.sport === 'football' ? 'grid-cols-3' : 'grid-cols-2'
                      }`}
                    >
                      <button
                        type="button"
                        disabled={isFinal}
                        onClick={() => handleSelectPick(match, 'home')}
                        aria-pressed={userPick?.selection === 'home'}
                        className={`flex min-h-[42px] items-center justify-between border px-3.5 py-2 text-xs font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-75 ${
                          userPick?.selection === 'home'
                            ? 'border-[#0F6B46] bg-[#0F6B46] text-white'
                            : 'border-[#DFE3E8] bg-white text-[#11161C] hover:border-[#11161C]'
                        }`}
                      >
                        <span className="truncate">{match.home.shortName}</span>
                        {match.communityPoll && (
                          <span
                            className={`ml-2 font-mono-num ${
                              userPick?.selection === 'home' ? 'text-white/85' : 'text-[#687584]'
                            }`}
                          >
                            {match.communityPoll.homePct}%
                          </span>
                        )}
                      </button>

                      {match.sport === 'football' && (
                        <button
                          type="button"
                          disabled={isFinal}
                          onClick={() => handleSelectPick(match, 'draw')}
                          aria-pressed={userPick?.selection === 'draw'}
                          className={`flex min-h-[42px] items-center justify-between border px-3.5 py-2 text-xs font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-75 ${
                            userPick?.selection === 'draw'
                              ? 'border-[#0F6B46] bg-[#0F6B46] text-white'
                              : 'border-[#DFE3E8] bg-white text-[#11161C] hover:border-[#11161C]'
                          }`}
                        >
                          <span>Draw</span>
                          {match.communityPoll?.drawPct !== undefined && (
                            <span
                              className={`ml-2 font-mono-num ${
                                userPick?.selection === 'draw' ? 'text-white/85' : 'text-[#687584]'
                              }`}
                            >
                              {match.communityPoll.drawPct}%
                            </span>
                          )}
                        </button>
                      )}

                      <button
                        type="button"
                        disabled={isFinal}
                        onClick={() => handleSelectPick(match, 'away')}
                        aria-pressed={userPick?.selection === 'away'}
                        className={`flex min-h-[42px] items-center justify-between border px-3.5 py-2 text-xs font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-75 ${
                          userPick?.selection === 'away'
                            ? 'border-[#0F6B46] bg-[#0F6B46] text-white'
                            : 'border-[#DFE3E8] bg-white text-[#11161C] hover:border-[#11161C]'
                        }`}
                      >
                        <span className="truncate">{match.away.shortName}</span>
                        {match.communityPoll && (
                          <span
                            className={`ml-2 font-mono-num ${
                              userPick?.selection === 'away' ? 'text-white/85' : 'text-[#687584]'
                            }`}
                          >
                            {match.communityPoll.awayPct}%
                          </span>
                        )}
                      </button>
                    </div>

                    {/* Optional margin guess */}
                    {userPick && !isFinal && (
                      <div className="mt-3 flex flex-wrap items-center gap-2">
                        <span className="text-[11px] text-[#687584]">
                          Optional margin (+{POINTS_EXACT_MARGIN_BONUS} pts):
                        </span>
                        {margins.map((m) => (
                          <button
                            key={m}
                            type="button"
                            onClick={() => handleSelectMargin(match, m)}
                            className={`border px-2.5 py-1 font-mono-num text-[11px] transition-colors ${
                              userPick.marginGuess === m
                                ? 'border-[#11161C] bg-[#11161C] text-white'
                                : 'border-[#DFE3E8] bg-[#FAFBFB] text-[#4E5B69] hover:border-[#11161C]'
                            }`}
                          >
                            {m}
                          </button>
                        ))}
                      </div>
                    )}

                    {/* Community poll bar */}
                    {match.communityPoll && (
                      <div className="mt-3.5 space-y-1">
                        <div className="flex h-1 w-full overflow-hidden bg-[#EDF0F2]">
                          <div
                            className="h-full bg-[#0F6B46]"
                            style={{ width: `${match.communityPoll.homePct}%` }}
                          />
                          {match.communityPoll.drawPct !== undefined && (
                            <div
                              className="h-full bg-[#9AA5B1]"
                              style={{ width: `${match.communityPoll.drawPct}%` }}
                            />
                          )}
                          <div
                            className="h-full bg-[#11161C]/70"
                            style={{ width: `${match.communityPoll.awayPct}%` }}
                          />
                        </div>
                        <p className="text-[11px] text-[#687584]">
                          Community Poll (Simulated) ·{' '}
                          <span className="font-mono-num">
                            {match.communityPoll.totalPicks.toLocaleString()}
                          </span>{' '}
                          free entries
                        </p>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          ) : (
            /* 8-Team Single Elimination Knockout Bracket */
            <div className="border border-[#DFE3E8] bg-white p-6">
              <div className="mb-6 flex flex-wrap items-baseline justify-between gap-2 border-b border-[#EDF0F2] pb-4">
                <div>
                  <h2 className="font-display text-2xl font-bold text-[#11161C]">
                    Knockout Cup Bracket
                  </h2>
                  <p className="text-xs text-[#687584]">
                    Click teams to advance them through Quarterfinals, Semifinals, and Final.
                  </p>
                </div>
                <span className="font-mono-num text-xs font-medium text-[#11161C]">
                  {bracketCount} / 7 picks completed
                </span>
              </div>

              <div className="overflow-x-auto pb-2">
                <div className="grid min-w-[660px] grid-cols-3 items-center gap-8">
                  {/* Quarterfinals */}
                  <div className="space-y-4">
                    <p className="text-xs font-semibold text-[#687584]">Quarterfinals</p>
                    {qfPairs.map(([a, b], qfIdx) => (
                      <div key={qfIdx} className="divide-y divide-[#DFE3E8] border border-[#DFE3E8]">
                        {[a, b].map((team) => {
                          const selected = bracket.qf[qfIdx] === team.id;
                          return (
                            <button
                              key={team.id}
                              type="button"
                              onClick={() => setBracket((prev) => selectQfWinner(prev, qfIdx, team.id))}
                              className={`flex min-h-[40px] w-full items-center justify-between px-3 py-2 text-left text-xs font-medium transition-colors ${
                                selected
                                  ? 'bg-[#0F6B46] text-white'
                                  : 'bg-white text-[#11161C] hover:bg-[#F5F6F7]'
                              }`}
                            >
                              <span className="truncate">
                                <span
                                  className={`mr-2 font-mono-num ${
                                    selected ? 'text-white/75' : 'text-[#687584]'
                                  }`}
                                >
                                  {team.seed}
                                </span>
                                {team.name}
                              </span>
                              <span className="font-mono-num text-[11px] opacity-75">
                                {team.code}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    ))}
                  </div>

                  {/* Semifinals */}
                  <div className="space-y-16">
                    <p className="text-xs font-semibold text-[#687584]">Semifinals</p>
                    {sfPairs.map((pair, sfIdx) => (
                      <div key={sfIdx} className="divide-y divide-[#DFE3E8] border border-[#DFE3E8]">
                        {pair.map((team, slot) => {
                          if (!team) {
                            return (
                              <div
                                key={slot}
                                className="flex min-h-[40px] items-center bg-[#FAFBFB] px-3 py-2 text-xs text-[#687584]"
                              >
                                TBD (pick QF)
                              </div>
                            );
                          }
                          const selected = bracket.sf[sfIdx] === team.id;
                          return (
                            <button
                              key={team.id}
                              type="button"
                              onClick={() => setBracket((prev) => selectSfWinner(prev, sfIdx, team.id))}
                              className={`flex min-h-[40px] w-full items-center justify-between px-3 py-2 text-left text-xs font-medium transition-colors ${
                                selected
                                  ? 'bg-[#0F6B46] text-white'
                                  : 'bg-white text-[#11161C] hover:bg-[#F5F6F7]'
                              }`}
                            >
                              <span className="truncate">{team.name}</span>
                              <span className="font-mono-num text-[11px] opacity-75">
                                {team.code}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    ))}
                  </div>

                  {/* Final & Champion */}
                  <div className="space-y-6">
                    <p className="text-xs font-semibold text-[#687584]">Championship Final</p>
                    <div className="divide-y divide-[#DFE3E8] border border-[#DFE3E8]">
                      {finalPair.map((team, slot) => {
                        if (!team) {
                          return (
                            <div
                              key={slot}
                              className="flex min-h-[42px] items-center bg-[#FAFBFB] px-3 py-2 text-xs text-[#687584]"
                            >
                              TBD (pick SF)
                            </div>
                          );
                        }
                        const selected = bracket.final === team.id;
                        return (
                          <button
                            key={team.id}
                            type="button"
                            onClick={() => setBracket((prev) => selectFinalWinner(prev, team.id))}
                            className={`flex min-h-[42px] w-full items-center justify-between px-3 py-2 text-left text-xs font-semibold transition-colors ${
                              selected
                                ? 'bg-[#0F6B46] text-white'
                                : 'bg-white text-[#11161C] hover:bg-[#F5F6F7]'
                            }`}
                          >
                            <span className="truncate">{team.name}</span>
                            <span className="font-mono-num text-[11px] opacity-75">
                              {team.code}
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    <div className="border border-[#DFE3E8] bg-[#FAFBFB] p-4">
                      <p className="text-[11px] text-[#687584]">Projected Champion</p>
                      <p className="mt-1 font-display text-2xl font-bold text-[#11161C]">
                        {champion ? champion.name : 'Select finalists'}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Right: Community Points Leaderboard */}
        <aside className="border border-[#DFE3E8] bg-white lg:col-span-4" aria-label="Points leaderboard">
          <div className="border-b border-[#DFE3E8] px-5 py-4">
            <h2 className="font-display text-xl font-bold text-[#11161C]">
              Points Leaderboard
            </h2>
            <p className="text-xs text-[#687584]">
              Demo Standings · Non-monetary points only
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#EDF0F2] text-[#687584]">
                  <th className="py-2.5 pl-5 pr-2 font-medium">#</th>
                  <th className="px-2 py-2.5 font-medium">Player</th>
                  <th className="px-2 py-2.5 text-right font-medium">Acc</th>
                  <th className="py-2.5 pl-2 pr-5 text-right font-medium">Pts</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EDF0F2] tabular-nums">
                {leaderboard.map((row, idx) => (
                  <tr
                    key={row.handle}
                    className={row.isUser ? 'bg-[#EAF4EF]/65 font-semibold' : 'hover:bg-[#FAFBFB]'}
                  >
                    <td className="py-2.5 pl-5 pr-2 font-mono-num text-[#687584]">{idx + 1}</td>
                    <td className="px-2 py-2.5 text-[#11161C]">
                      {row.handle}
                      <span className="ml-2 font-normal text-[11px] text-[#687584]">
                        {row.exactPicks} exact
                      </span>
                    </td>
                    <td className="px-2 py-2.5 text-right font-mono-num text-[#4E5B69]">
                      {row.accuracyPct}%
                    </td>
                    <td className="py-2.5 pl-2 pr-5 text-right font-mono-num text-[#11161C]">
                      {row.points}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="border-t border-[#EDF0F2] px-5 py-3 text-[11px] leading-relaxed text-[#687584]">
            Leaderboard baselines are illustrative demo figures; your score reflects picks saved in
            this browser.
          </div>
        </aside>
      </div>
    </div>
  );
}
