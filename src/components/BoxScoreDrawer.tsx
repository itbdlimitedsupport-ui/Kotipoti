import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { sportsService } from '../services/sportsService';
import type { CricketInnings, Match, MatchDetail } from '../types/sports';

interface BoxScoreDrawerProps {
  match: Match | null;
  tickOffset: number;
  onClose: () => void;
  onPredict: (matchId: string) => void;
}

function RunRateChart({ innings }: { innings: CricketInnings }) {
  const maxVal = Math.max(12, ...innings.overTotals);
  const barCount = innings.overTotals.length;
  const chartW = 480;
  const chartH = 120;
  const padB = 20;
  const usableH = chartH - padB;
  const gap = 2;
  const barW = Math.max(3, (chartW - gap * barCount) / barCount);

  return (
    <div>
      <div className="mb-2 flex items-baseline justify-between">
        <p className="text-xs font-medium text-[#11161C]">Runs per over ({innings.teamName})</p>
        <p className="font-mono-num text-xs text-[#687584]">
          RR {innings.runRate.toFixed(2)} · {innings.overs} ov
        </p>
      </div>
      <div className="border border-[#EDF0F2] bg-[#FAFBFB] p-3">
        <svg
          viewBox={`0 0 ${chartW} ${chartH}`}
          className="h-32 w-full"
          role="img"
          aria-label={`Over by over runs chart for ${innings.teamName}`}
        >
          {[0, Math.round(maxVal / 2), maxVal].map((tick) => {
            const y = usableH - (tick / maxVal) * usableH + 4;
            return (
              <line
                key={tick}
                x1={0}
                x2={chartW}
                y1={y}
                y2={y}
                stroke="#DFE3E8"
                strokeDasharray="2 3"
              />
            );
          })}
          {innings.overTotals.map((runs, idx) => {
            const h = Math.max(2, (runs / maxVal) * usableH);
            const x = idx * (barW + gap);
            const y = usableH - h + 4;
            return (
              <rect
                key={idx}
                x={x}
                y={y}
                width={barW}
                height={h}
                fill={runs >= 10 ? '#0F6B46' : '#52606D'}
                opacity={runs >= 10 ? 0.95 : 0.72}
              >
                <title>{`Over ${idx + 1}: ${runs} runs`}</title>
              </rect>
            );
          })}
          <text x={0} y={chartH - 2} fontSize="9" fill="#687584" fontFamily="IBM Plex Mono, monospace">
            Over 1
          </text>
          <text
            x={chartW}
            y={chartH - 2}
            textAnchor="end"
            fontSize="9"
            fill="#687584"
            fontFamily="IBM Plex Mono, monospace"
          >
            Over {barCount}
          </text>
        </svg>
      </div>
    </div>
  );
}

export function BoxScoreDrawer({ match, tickOffset, onClose, onPredict }: BoxScoreDrawerProps) {
  const [detail, setDetail] = useState<MatchDetail | null>(null);
  const [loading, setLoading] = useState(false);
  const [inningsIndex, setInningsIndex] = useState(0);

  useEffect(() => {
    if (!match) return;
    setInningsIndex(0);
    let active = true;
    setLoading(true);
    sportsService
      .getMatchDetail(match.id, tickOffset)
      .then((env) => {
        if (active) setDetail(env.data);
      })
      .catch(() => {
        if (active) setDetail(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [match, tickOffset]);

  useEffect(() => {
    if (!match) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [match, onClose]);

  if (!match) return null;

  const activeInnings = detail?.cricketInnings?.[inningsIndex];

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#0B1117]/45 backdrop-blur-[1px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`${match.home.name} vs ${match.away.name} box score`}
    >
      <div
        className="flex h-full w-full max-w-2xl flex-col overflow-hidden border-l border-[#DFE3E8] bg-white"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drawer Header */}
        <div className="flex items-start justify-between gap-4 border-b border-[#DFE3E8] px-6 py-5">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#687584]">
              <span className="font-semibold text-[#B42318]">
                {match.status === 'live' ? 'Live' : match.status === 'upcoming' ? 'Upcoming' : 'Final'}
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-num text-[#11161C]">{match.clockLabel}</span>
              <span aria-hidden="true">·</span>
              <span>{match.competition}</span>
              <span aria-hidden="true">·</span>
              <span>Simulated / Delayed Feed</span>
            </div>
            <h2 className="mt-2 font-display text-3xl font-bold text-[#11161C]">
              {match.home.shortName}{' '}
              <span className="font-mono-num">{match.home.score}</span>
              {' '}
              <span className="font-sans text-lg font-normal text-[#687584]">vs</span>
              {' '}
              <span className="font-mono-num">{match.away.score}</span>{' '}
              {match.away.shortName}
            </h2>
            <p className="mt-1 text-xs text-[#4E5B69]">
              {match.venue}, {match.city} · {match.round}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close box score drawer"
            className="flex h-10 w-10 shrink-0 items-center justify-center border border-[#DFE3E8] text-[#11161C] transition-colors hover:bg-[#F5F6F7]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Drawer Body */}
        <div className="flex-1 space-y-6 overflow-y-auto px-6 py-6">
          {loading && (
            <div className="space-y-3" aria-busy="true">
              <div className="h-16 animate-pulse bg-[#F5F6F7]" />
              <div className="h-40 animate-pulse bg-[#F5F6F7]" />
            </div>
          )}

          {!loading && detail && (
            <>
              <div className="space-y-2 border-b border-[#EDF0F2] pb-5">
                <p className="text-sm leading-relaxed text-[#11161C]">{detail.narrativeSummary}</p>
                <p className="text-xs text-[#687584]">
                  {detail.officials}
                  {detail.attendance ? ` · Attendance ${detail.attendance}` : ''}
                  {detail.conditions ? ` · ${detail.conditions}` : ''}
                </p>
              </div>

              {/* Football View */}
              {match.sport === 'football' && detail.footballStats && (
                <section className="space-y-4">
                  <h3 className="font-display text-xl font-bold text-[#11161C]">Match Statistics</h3>
                  <div className="space-y-3.5">
                    {detail.footballStats.map((stat) => {
                      const total = stat.homeValue + stat.awayValue || 1;
                      const homePct = Math.round((stat.homeValue / total) * 100);
                      return (
                        <div key={stat.label} className="space-y-1.5">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-mono-num font-semibold text-[#11161C]">
                              {stat.home}
                            </span>
                            <span className="text-[#4E5B69]">{stat.label}</span>
                            <span className="font-mono-num font-semibold text-[#11161C]">
                              {stat.away}
                            </span>
                          </div>
                          <div className="flex h-1.5 w-full overflow-hidden bg-[#EDF0F2]">
                            <div
                              className="h-full bg-[#0F6B46]"
                              style={{ width: `${homePct}%` }}
                            />
                            <div
                              className="h-full bg-[#9AA5B1]"
                              style={{ width: `${100 - homePct}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>
              )}

              {match.sport === 'football' && detail.footballEvents && detail.footballEvents.length > 0 && (
                <section className="space-y-3 border-t border-[#EDF0F2] pt-5">
                  <h3 className="font-display text-xl font-bold text-[#11161C]">Event Timeline</h3>
                  <ol className="divide-y divide-[#EDF0F2] border-y border-[#EDF0F2]">
                    {detail.footballEvents.map((ev) => (
                      <li key={ev.id} className="flex items-center justify-between gap-4 py-3 text-xs">
                        <div className="flex items-baseline gap-3">
                          <span className="w-8 font-mono-num font-semibold text-[#11161C]">
                            {ev.minute}
                          </span>
                          <div>
                            <span className="font-semibold text-[#11161C]">{ev.player}</span>
                            {ev.detail && <span className="text-[#687584]"> · {ev.detail}</span>}
                          </div>
                        </div>
                        <span className="shrink-0 capitalize text-[#4E5B69]">
                          {ev.type} · {ev.team === 'home' ? match.home.code : match.away.code}
                        </span>
                      </li>
                    ))}
                  </ol>
                </section>
              )}

              {/* Cricket View */}
              {match.sport === 'cricket' && detail.cricketInnings && detail.cricketInnings.length > 0 && (
                <section className="space-y-6">
                  {detail.cricketInnings.length > 1 && (
                    <div className="flex items-center gap-1 bg-[#E9ECEF] p-1">
                      {detail.cricketInnings.map((inn, idx) => (
                        <button
                          key={inn.teamName}
                          type="button"
                          onClick={() => setInningsIndex(idx)}
                          className={`flex-1 whitespace-nowrap px-3 py-1.5 text-xs font-semibold transition-colors ${
                            inningsIndex === idx
                              ? 'bg-white text-[#11161C]'
                              : 'text-[#4E5B69] hover:text-[#11161C]'
                          }`}
                        >
                          {inn.teamName} ({inn.total})
                        </button>
                      ))}
                    </div>
                  )}

                  {activeInnings && (
                    <>
                      <RunRateChart innings={activeInnings} />

                      <div>
                        <h3 className="mb-2 font-display text-xl font-bold text-[#11161C]">
                          Batting — {activeInnings.teamName}
                        </h3>
                        <div className="overflow-x-auto border-y border-[#DFE3E8]">
                          <table className="w-full text-left text-xs">
                            <thead>
                              <tr className="border-b border-[#EDF0F2] text-[#687584]">
                                <th className="py-2 pr-3 font-medium">Batter</th>
                                <th className="px-2 py-2 text-right font-medium">R</th>
                                <th className="px-2 py-2 text-right font-medium">B</th>
                                <th className="px-2 py-2 text-right font-medium">4s</th>
                                <th className="px-2 py-2 text-right font-medium">6s</th>
                                <th className="py-2 pl-2 text-right font-medium">SR</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-[#EDF0F2] tabular-nums">
                              {activeInnings.batting.map((b) => (
                                <tr key={b.player}>
                                  <td className="py-2.5 pr-3">
                                    <div className="font-medium text-[#11161C]">{b.player}</div>
                                    <div className="text-[11px] text-[#687584]">{b.dismissal}</div>
                                  </td>
                                  <td className="px-2 py-2.5 text-right font-mono-num font-semibold text-[#11161C]">
                                    {b.runs}
                                  </td>
                                  <td className="px-2 py-2.5 text-right font-mono-num text-[#4E5B69]">
                                    {b.balls}
                                  </td>
                                  <td className="px-2 py-2.5 text-right font-mono-num text-[#4E5B69]">
                                    {b.fours}
                                  </td>
                                  <td className="px-2 py-2.5 text-right font-mono-num text-[#4E5B69]">
                                    {b.sixes}
                                  </td>
                                  <td className="py-2.5 pl-2 text-right font-mono-num text-[#4E5B69]">
                                    {b.strikeRate.toFixed(1)}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>

                      <div>
                        <h3 className="mb-2 font-display text-xl font-bold text-[#11161C]">
                          Bowling
                        </h3>
                        <div className="overflow-x-auto border-y border-[#DFE3E8]">
                          <table className="w-full text-left text-xs">
                            <thead>
                              <tr className="border-b border-[#EDF0F2] text-[#687584]">
                                <th className="py-2 pr-3 font-medium">Bowler</th>
                                <th className="px-2 py-2 text-right font-medium">O</th>
                                <th className="px-2 py-2 text-right font-medium">M</th>
                                <th className="px-2 py-2 text-right font-medium">R</th>
                                <th className="px-2 py-2 text-right font-medium">W</th>
                                <th className="py-2 pl-2 text-right font-medium">Econ</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-[#EDF0F2] tabular-nums">
                              {activeInnings.bowling.map((bw) => (
                                <tr key={bw.player}>
                                  <td className="py-2.5 pr-3 font-medium text-[#11161C]">
                                    {bw.player}
                                  </td>
                                  <td className="px-2 py-2.5 text-right font-mono-num text-[#4E5B69]">
                                    {bw.overs}
                                  </td>
                                  <td className="px-2 py-2.5 text-right font-mono-num text-[#4E5B69]">
                                    {bw.maidens}
                                  </td>
                                  <td className="px-2 py-2.5 text-right font-mono-num text-[#4E5B69]">
                                    {bw.runs}
                                  </td>
                                  <td className="px-2 py-2.5 text-right font-mono-num font-semibold text-[#11161C]">
                                    {bw.wickets}
                                  </td>
                                  <td className="py-2.5 pl-2 text-right font-mono-num text-[#4E5B69]">
                                    {bw.economy.toFixed(2)}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>

                      {activeInnings.fallOfWickets.length > 0 && (
                        <div className="text-xs text-[#4E5B69]">
                          <span className="font-semibold text-[#11161C]">Fall of wickets: </span>
                          {activeInnings.fallOfWickets.join(' · ')}
                        </div>
                      )}
                    </>
                  )}
                </section>
              )}
            </>
          )}
        </div>

        {/* Drawer Footer */}
        <div className="flex items-center justify-between gap-4 border-t border-[#DFE3E8] bg-[#FAFBFB] px-6 py-4">
          <span className="text-xs text-[#687584]">
            Informational scorecard only · Zero monetary wagering
          </span>
          {match.predictorOpen && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onPredict(match.id);
              }}
              className="whitespace-nowrap bg-[#0F6B46] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#0B5638]"
            >
              Open in Predictor
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
