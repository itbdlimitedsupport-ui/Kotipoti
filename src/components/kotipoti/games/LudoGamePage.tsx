import { useState } from 'react';
import { Dices, RotateCcw, Trophy } from 'lucide-react';
import { useKotipoti } from '../../../context/KotipotiContext';
import { KOTIPOTI_ASSETS } from '../../../data/kotipotiData';
import { secureRandomInt } from '../../../utils/gameEngines';
import { resolveEffectiveWinRate, shouldPlayerWin } from '../../../utils/gameWinRate';
import { formatBdt } from '../../../utils/kotipotiFormat';
import { ChipSelector, GameHistoryList, GamePageShell } from './GamePageShell';

const DIE_FACES = ['⚀', '⚁', '⚂', '⚃', '⚄', '⚅'];
const TRACK_LEN = 24;
const SAFE_CELLS = new Set([0, 6, 12, 18]);

interface LudoToken {
  id: number;
  progress: number; // -1 = home, 0..TRACK_LEN = track, TRACK_LEN+1 = finished
}

export function LudoGamePage({
  onBackHome,
  onOpenWallet,
}: {
  onBackHome: () => void;
  onOpenWallet: () => void;
}) {
  const { appSettings, placeVirtualPlay, showToast } = useKotipoti();
  const [stake, setStake] = useState(50);
  const [active, setActive] = useState(false);
  const [turn, setTurn] = useState<'player' | 'ai'>('player');
  const [dice, setDice] = useState<number>(6);
  const [rolling, setRolling] = useState(false);
  const [statusText, setStatusText] = useState('এন্ট্রি ফি দিয়ে নতুন লুডু ম্যাচ শুরু করুন!');
  const [playerTokens, setPlayerTokens] = useState<LudoToken[]>([
    { id: 0, progress: -1 },
    { id: 1, progress: -1 },
  ]);
  const [aiTokens, setAiTokens] = useState<LudoToken[]>([
    { id: 0, progress: -1 },
    { id: 1, progress: -1 },
  ]);
  const [needsMove, setNeedsMove] = useState(false);
  const [winner, setWinner] = useState<'player' | 'ai' | null>(null);

  async function startMatch() {
    const res = await placeVirtualPlay({
      gameId: 'ludo-boss',
      gameTitle: 'লুডু বস (এন্ট্রি)',
      selection: 'বনাম AI ম্যাচ',
      outcome: 'ম্যাচ শুরু',
      stake,
      payout: 0,
      status: 'pending',
    });
    if (!res.ok) return;
    setPlayerTokens([
      { id: 0, progress: -1 },
      { id: 1, progress: -1 },
    ]);
    setAiTokens([
      { id: 0, progress: -1 },
      { id: 1, progress: -1 },
    ]);
    setTurn('player');
    setWinner(null);
    setNeedsMove(false);
    setActive(true);
    setStatusText('আপনার পালা! ডাইস রোল করুন।');
  }

  function canMoveToken(tok: LudoToken, roll: number): boolean {
    if (tok.progress >= TRACK_LEN + 1) return false;
    if (tok.progress === -1) return roll === 6;
    return tok.progress + roll <= TRACK_LEN + 1;
  }

  function toGlobalCell(progress: number, isAi: boolean): number {
    if (progress < 0 || progress >= TRACK_LEN) return -1;
    return isAi ? (progress + TRACK_LEN / 2) % TRACK_LEN : progress;
  }

  async function finishGame(who: 'player' | 'ai') {
    setWinner(who);
    setActive(false);
    setNeedsMove(false);
    if (who === 'player') {
      const prize = Math.round(stake * 2);
      setStatusText(`অভিনন্দন! আপনি জিতেছেন +${formatBdt(prize, false)}`);
      await placeVirtualPlay({
        gameId: 'ludo-boss',
        gameTitle: 'লুডু বস (বিজয়)',
        selection: 'বনাম AI',
        outcome: 'আপনি বিজয়ী!',
        stake: 0,
        payout: prize,
        status: 'won',
      }).catch(() => {});
      showToast(`লুডু বিজয়! +${formatBdt(prize, false)}`);
    } else {
      setStatusText('AI প্রতিপক্ষ জিতে গেছে — আবার চেষ্টা করুন!');
      showToast('AI জিতেছে — পরের ম্যাচে জিতুন!');
    }
  }

  function runAiTurn(currentPlayer: LudoToken[], currentAi: LudoToken[]) {
    setTurn('ai');
    setStatusText('AI ডাইস রোল করছে...');
    window.setTimeout(() => {
      const winRate = resolveEffectiveWinRate(appSettings, 'ludo-boss');
      const favorPlayer = shouldPlayerWin(winRate);
      const roll = favorPlayer
        ? secureRandomInt(3) + 1 // softer AI roll when player win rate is high
        : currentAi.every((t) => t.progress === -1) && winRate <= 25
          ? 6
          : secureRandomInt(6) + 1;
      setDice(roll);
      const movable = currentAi.filter((t) => canMoveToken(t, roll));
      if (movable.length === 0) {
        setTurn('player');
        setStatusText(`AI পেল ${roll} (কোনো গুটি নড়েনি)। আপনার পালা!`);
        return;
      }
      // Prefer advancing furthest or spawning
      const chosen = movable.sort((a, b) => b.progress - a.progress)[0];
      const nextAi = currentAi.map((t) =>
        t.id === chosen.id ? { ...t, progress: t.progress === -1 ? 0 : t.progress + roll } : t,
      );
      let nextPlayer = currentPlayer;
      const movedTok = nextAi.find((t) => t.id === chosen.id)!;
      const globalCell = toGlobalCell(movedTok.progress, true);
      if (globalCell >= 0 && !SAFE_CELLS.has(globalCell)) {
        nextPlayer = currentPlayer.map((pt) =>
          toGlobalCell(pt.progress, false) === globalCell ? { ...pt, progress: -1 } : pt,
        );
      }
      setAiTokens(nextAi);
      setPlayerTokens(nextPlayer);

      if (nextAi.every((t) => t.progress >= TRACK_LEN + 1)) {
        void finishGame('ai');
        return;
      }
      if (roll === 6) {
        setStatusText('AI ৬ পেয়েছে — আরেকটি রোল!');
        runAiTurn(nextPlayer, nextAi);
      } else {
        setTurn('player');
        setStatusText(`AI পেল ${roll}। এখন আপনার পালা!`);
      }
    }, 650);
  }

  function handlePlayerRoll() {
    if (!active || turn !== 'player' || needsMove || rolling) return;
    setRolling(true);
    window.setTimeout(() => {
      const winRate = resolveEffectiveWinRate(appSettings, 'ludo-boss');
      const favorPlayer = shouldPlayerWin(winRate);
      const roll =
        favorPlayer && playerTokens.some((t) => t.progress === -1) && winRate >= 65
          ? 6
          : favorPlayer
            ? secureRandomInt(3) + 4 // stronger roll (4-6) when win rate favors player
            : winRate <= 0
              ? secureRandomInt(5) + 1 // never rolls 6 at 0%
              : secureRandomInt(6) + 1;
      setDice(roll);
      setRolling(false);
      const movable = playerTokens.filter((t) => canMoveToken(t, roll));
      if (movable.length === 0) {
        setStatusText(`আপনি পেলেন ${roll} — ঘর থেকে বের হতে ৬ লাগবে!`);
        runAiTurn(playerTokens, aiTokens);
      } else if (movable.length === 1) {
        handleMovePlayerToken(movable[0].id, roll);
      } else {
        setNeedsMove(true);
        setStatusText(`আপনি পেলেন ${roll}! কোন লাল গুটিটি চালাবেন ট্যাপ করুন।`);
      }
    }, 350);
  }

  function handleMovePlayerToken(tokenId: number, rollVal = dice) {
    if (!active || turn !== 'player') return;
    const tok = playerTokens.find((t) => t.id === tokenId);
    if (!tok || !canMoveToken(tok, rollVal)) return;

    const nextProgress = tok.progress === -1 ? 0 : tok.progress + rollVal;
    const nextPlayer = playerTokens.map((t) =>
      t.id === tokenId ? { ...t, progress: nextProgress } : t,
    );
    let nextAi = aiTokens;
    let captured = false;
    const globalCell = toGlobalCell(nextProgress, false);
    if (globalCell >= 0 && !SAFE_CELLS.has(globalCell)) {
      nextAi = aiTokens.map((at) => {
        if (toGlobalCell(at.progress, true) === globalCell) {
          captured = true;
          return { ...at, progress: -1 };
        }
        return at;
      });
    }

    setPlayerTokens(nextPlayer);
    setAiTokens(nextAi);
    setNeedsMove(false);

    if (nextPlayer.every((t) => t.progress >= TRACK_LEN + 1)) {
      void finishGame('player');
      return;
    }

    if (rollVal === 6 || captured) {
      setStatusText(captured ? 'বুম! AI গুটি কেটেছেন — আরেকটি রোল!' : '৬ পেয়েছেন — আরেকটি রোল করুন!');
    } else {
      runAiTurn(nextPlayer, nextAi);
    }
  }

  // Visual track grid cells mapped cleanly around a 7x7 square
  const playerCells = playerTokens.map((t) => toGlobalCell(t.progress, false));
  const aiCells = aiTokens.map((t) => toGlobalCell(t.progress, true));

  return (
    <GamePageShell
      title="লুডু বস (Ludo)"
      subtitle="২টি গুটি নিয়ে ২৪ ঘরের ট্র্যাক ঘুরে প্রথমে ঘরে পৌঁছান — বিজয়ে ২× পুরস্কার!"
      engineBadge="রিয়েল লুডু · বনাম AI"
      accentGradient="from-[#DC2626] via-[#991B1B] to-[#14532D]"
      onBackHome={onBackHome}
      onOpenWallet={onOpenWallet}
    >
      {/* Banner + Quick Status */}
      <div className="flex items-center gap-3 rounded-2xl border border-[#F59E0B]/30 bg-black/40 p-3">
        <img
          src={KOTIPOTI_ASSETS.ludoArt}
          alt="Ludo Boss"
          className="h-14 w-14 shrink-0 rounded-xl border border-white/20 object-cover"
        />
        <div className="min-w-0 flex-1">
          <p className="text-xs font-extrabold text-[#FDE68A]">{statusText}</p>
          <p className="mt-1 text-[10px] text-slate-300">
            আপনার গুটি (লাল): {playerTokens.filter((t) => t.progress >= TRACK_LEN + 1).length}/2 ঘরে ·
            AI (সবুজ): {aiTokens.filter((t) => t.progress >= TRACK_LEN + 1).length}/2 ঘরে
          </p>
        </div>
      </div>

      {/* Ludo Race Board */}
      <section className="space-y-3 rounded-3xl border-4 border-[#F59E0B]/60 bg-[#FAF3E0] p-3.5 text-slate-900 shadow-2xl">
        {/* Top Homes */}
        <div className="grid grid-cols-2 gap-3">
          <div className="flex items-center justify-between rounded-2xl border-2 border-red-600 bg-red-100 p-2.5">
            <span className="text-[11px] font-black text-red-700">আপনি (লাল)</span>
            <div className="flex gap-1.5">
              {playerTokens.map((t) => (
                <span
                  key={t.id}
                  className={`flex h-6 w-6 items-center justify-center rounded-full border-2 border-white text-[10px] font-black text-white shadow ${
                    t.progress === -1
                      ? 'bg-red-600'
                      : t.progress >= TRACK_LEN + 1
                        ? 'bg-amber-500'
                        : 'bg-red-300/60 text-red-900'
                  }`}
                >
                  {t.progress >= TRACK_LEN + 1 ? '★' : t.id + 1}
                </span>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between rounded-2xl border-2 border-emerald-700 bg-emerald-100 p-2.5">
            <span className="text-[11px] font-black text-emerald-800">AI (সবুজ)</span>
            <div className="flex gap-1.5">
              {aiTokens.map((t) => (
                <span
                  key={t.id}
                  className={`flex h-6 w-6 items-center justify-center rounded-full border-2 border-white text-[10px] font-black text-white shadow ${
                    t.progress === -1
                      ? 'bg-emerald-600'
                      : t.progress >= TRACK_LEN + 1
                        ? 'bg-amber-500'
                        : 'bg-emerald-300/60 text-emerald-900'
                  }`}
                >
                  {t.progress >= TRACK_LEN + 1 ? '★' : t.id + 1}
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* 24-cell Classic Track Grid */}
        <div className="grid grid-cols-6 gap-1.5 rounded-2xl border border-amber-300 bg-white p-2">
          {Array.from({ length: TRACK_LEN }, (_, cell) => {
            const pHere = playerCells
              .map((c, idx) => (c === cell ? idx : -1))
              .filter((x) => x >= 0);
            const aHere = aiCells
              .map((c, idx) => (c === cell ? idx : -1))
              .filter((x) => x >= 0);
            const isSafe = SAFE_CELLS.has(cell);
            return (
              <div
                key={cell}
                className={`relative flex h-11 flex-col items-center justify-center rounded-lg border text-[9px] font-bold ${
                  cell === 0
                    ? 'border-red-400 bg-red-50'
                    : cell === 12
                      ? 'border-emerald-400 bg-emerald-50'
                      : isSafe
                        ? 'border-amber-400 bg-amber-50'
                        : 'border-slate-200 bg-slate-50'
                }`}
              >
                <span className="absolute left-1 top-0.5 text-[7px] text-slate-400">
                  {isSafe ? '★' : cell + 1}
                </span>
                <div className="flex flex-wrap items-center justify-center gap-0.5">
                  {pHere.map((idx) => (
                    <span
                      key={`p${idx}`}
                      className="flex h-5 w-5 items-center justify-center rounded-full border border-white bg-red-600 text-[9px] font-black text-white shadow"
                    >
                      {idx + 1}
                    </span>
                  ))}
                  {aHere.map((idx) => (
                    <span
                      key={`a${idx}`}
                      className="flex h-5 w-5 items-center justify-center rounded-full border border-white bg-emerald-600 text-[9px] font-black text-white shadow"
                    >
                      A
                    </span>
                  ))}
                </div>
              </div>
            );
          })}
        </div>

        {/* Dice & Controls */}
        <div className="flex items-center justify-between gap-3 rounded-2xl bg-slate-900 p-3 text-white">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border-2 border-[#FDE047] bg-white text-4xl leading-none text-red-600 shadow-lg">
            {rolling ? '🎲' : DIE_FACES[dice - 1]}
          </div>

          {!active ? (
            <button
              type="button"
              onClick={() => void startMatch()}
              className="kotipoti-gold-btn inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-full text-xs font-extrabold"
            >
              {winner ? <RotateCcw className="h-4 w-4" /> : <Trophy className="h-4 w-4" />}
              {winner ? 'আবার খেলুন' : 'ম্যাচ শুরু করুন'} ({formatBdt(stake, false)})
            </button>
          ) : needsMove ? (
            <div className="flex flex-1 gap-2">
              {playerTokens.map((t) => {
                const ok = canMoveToken(t, dice);
                return (
                  <button
                    key={t.id}
                    type="button"
                    disabled={!ok}
                    onClick={() => handleMovePlayerToken(t.id)}
                    className="flex-1 rounded-xl bg-red-600 py-3 text-xs font-extrabold text-white shadow disabled:opacity-35"
                  >
                    গুটি #{t.id + 1} চালান
                  </button>
                );
              })}
            </div>
          ) : (
            <button
              type="button"
              disabled={turn !== 'player' || rolling}
              onClick={handlePlayerRoll}
              className="kotipoti-gold-btn inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-full text-xs font-extrabold disabled:opacity-50"
            >
              <Dices className="h-4 w-4" />
              {turn === 'player' ? 'ডাইস রোল করুন' : 'AI খেলছে...'}
            </button>
          )}
        </div>
      </section>

      {!active && (
        <section className="kotipoti-glass rounded-3xl p-4">
          <ChipSelector stake={stake} onChange={setStake} />
        </section>
      )}

      <GameHistoryList gameId="ludo-boss" />
    </GamePageShell>
  );
}
