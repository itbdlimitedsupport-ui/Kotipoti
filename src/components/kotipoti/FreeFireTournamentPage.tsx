import { useState } from 'react';
import { ArrowLeft, CheckCircle2, Clock, KeyRound, MapPin, Swords, Trophy, Users, X } from 'lucide-react';
import { useKotipoti } from '../../context/KotipotiContext';
import { KOTIPOTI_ASSETS } from '../../data/kotipotiData';
import type { CloudFfTournament } from '../../firebase/kotipotiSync';
import { formatBdt } from '../../utils/kotipotiFormat';

export function FreeFireTournamentPage({ onBackHome }: { onBackHome: () => void }) {
  const { ffTournaments, ffRegistrations, registerFreeFire } = useKotipoti();
  const [selected, setSelected] = useState<CloudFfTournament | null>(null);
  const [ffUid, setFfUid] = useState('');
  const [ffIgn, setFfIgn] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleJoin() {
    if (!selected) return;
    setError(null);
    setSubmitting(true);
    const res = await registerFreeFire({ tournament: selected, ffUid, ffIgn });
    setSubmitting(false);
    if (!res.ok) {
      setError(res.message);
      return;
    }
    setFfUid('');
    setFfIgn('');
    setSelected(null);
  }

  return (
    <div className="space-y-4 pb-6">
      {/* Header */}
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBackHome}
          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 text-xs font-bold text-white"
        >
          <ArrowLeft className="h-4 w-4" /> হোম
        </button>
        <span className="rounded-full border border-emerald-400/35 bg-emerald-500/15 px-3 py-1 text-[11px] font-bold text-emerald-300">
          BD Esports Hub
        </span>
      </div>

      {/* Hero Poster */}
      <section className="overflow-hidden rounded-3xl border border-emerald-400/35 bg-gradient-to-br from-[#064E3B] via-[#0F172A] to-[#7F1D1D] p-4 text-center shadow-2xl">
        <img
          src={KOTIPOTI_ASSETS.freeFireArt}
          alt="Bangladesh Free Fire Tournament"
          className="mx-auto h-36 w-auto rounded-2xl bg-white/95 object-contain p-2 shadow-lg"
        />
        <h1 className="mt-3 text-xl font-black text-white">ফ্রি ফায়ার টুর্নামেন্ট হাব</h1>
        <p className="mt-1 text-xs text-emerald-100">
          আপনার Free Fire UID ও ইন-গেম নাম দিয়ে নিবন্ধন করুন — ম্যাচ শুরুর আগে রুম আইডি এখানে দেখা যাবে!
        </p>
      </section>

      {/* Tournament Cards */}
      <div className="space-y-3">
        {ffTournaments.map((t) => {
          const joined = ffRegistrations.find((r) => r.tournamentId === t.id);
          const pct = Math.min(100, Math.round((t.joinedCount / Math.max(1, t.maxSlots)) * 100));
          return (
            <article
              key={t.id}
              className="kotipoti-glass space-y-3 rounded-3xl border border-white/15 p-4 shadow-xl"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[10px] font-bold text-emerald-300">
                    <Swords className="h-3 w-3" /> {t.mode}
                  </span>
                  <h2 className="mt-1.5 text-sm font-extrabold text-white">{t.title}</h2>
                </div>
                <div className="rounded-xl bg-amber-500/20 px-3 py-1.5 text-right">
                  <p className="text-[9px] font-semibold text-amber-200">প্রাইজ পুল</p>
                  <p className="font-mono-num text-sm font-black text-[#FDE047]">
                    {formatBdt(t.prizePool, false)}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 rounded-2xl bg-black/35 p-2.5 text-[10px] text-slate-300">
                <div className="flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5 text-rose-400" /> {t.mapName}
                </div>
                <div className="flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5 text-sky-400" /> {t.startTime}
                </div>
                <div className="flex items-center justify-end gap-1 font-bold text-[#FDE68A]">
                  <Trophy className="h-3.5 w-3.5" /> ফি: {t.entryFee === 0 ? 'ফ্রি' : formatBdt(t.entryFee, false)}
                </div>
              </div>

              {/* Slot progress */}
              <div>
                <div className="mb-1 flex justify-between text-[10px] font-semibold text-slate-300">
                  <span className="inline-flex items-center gap-1">
                    <Users className="h-3 w-3" /> স্লট পূর্ণ
                  </span>
                  <span className="font-mono-num text-white">
                    {t.joinedCount} / {t.maxSlots}
                  </span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-white/10">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-[#FDE047]"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>

              {t.winnerIgn && (
                <div className="flex items-center justify-between gap-2 rounded-2xl border border-[#FDE047]/60 bg-gradient-to-r from-[#78350F] via-[#B45309] to-[#78350F] px-3.5 py-2.5 text-xs shadow-lg">
                  <div className="flex items-center gap-2 font-extrabold text-[#FEF08A]">
                    <Trophy className="h-4 w-4 shrink-0" />
                    <span>চ্যাম্পিয়ন: {t.winnerIgn}</span>
                  </div>
                  {typeof t.winnerPrize === 'number' && t.winnerPrize > 0 && (
                    <span className="font-mono-num shrink-0 rounded-full bg-black/35 px-2.5 py-0.5 font-black text-white">
                      {formatBdt(t.winnerPrize, false)}
                    </span>
                  )}
                </div>
              )}

              {joined ? (
                <div className="space-y-1.5 rounded-2xl border border-emerald-400/35 bg-emerald-500/15 p-3 text-xs">
                  <p className="inline-flex items-center gap-1.5 font-extrabold text-emerald-300">
                    <CheckCircle2 className="h-4 w-4" /> রেজিস্ট্রেশন সম্পন্ন ({joined.ffIgn} · UID: {joined.ffUid})
                  </p>
                  {t.roomId ? (
                    <p className="font-mono-num flex items-center gap-2 text-[11px] font-bold text-[#FDE68A]">
                      <KeyRound className="h-3.5 w-3.5" />
                      Room ID: {t.roomId} · Pass: {t.roomPass || '—'}
                    </p>
                  ) : (
                    <p className="text-[10px] text-emerald-100">
                      ম্যাচ শুরুর ১০ মিনিট আগে অ্যাডমিন রুম আইডি ও পাসওয়ার্ড আপডেট করবেন।
                    </p>
                  )}
                </div>
              ) : (
                <button
                  type="button"
                  disabled={t.joinedCount >= t.maxSlots || t.status === 'completed'}
                  onClick={() => {
                    setError(null);
                    setSelected(t);
                  }}
                  className="kotipoti-gold-btn min-h-[44px] w-full rounded-full text-xs font-extrabold disabled:opacity-50"
                >
                  {t.status === 'completed' ? 'টুর্নামেন্ট সমাপ্ত' : t.joinedCount >= t.maxSlots ? 'স্লট পূর্ণ' : 'এখনই রেজিস্ট্রেশন করুন'}
                </button>
              )}
            </article>
          );
        })}
      </div>

      {/* Registration Modal */}
      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-[360px] space-y-4 rounded-3xl border border-[#F59E0B]/40 bg-[#121026] p-5 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-extrabold text-[#FDE68A]">{selected.title}</h3>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="mb-1 block font-bold text-slate-200">Free Fire UID *</label>
                <input
                  type="text"
                  value={ffUid}
                  onChange={(e) => setFfUid(e.target.value)}
                  placeholder="যেমন: 1234567890"
                  className="font-mono-num w-full rounded-xl border border-white/15 bg-black/40 px-3.5 py-2.5 text-sm text-white outline-none focus:border-[#F59E0B]"
                />
              </div>
              <div>
                <label className="mb-1 block font-bold text-slate-200">ইন-গেম নাম (IGN) *</label>
                <input
                  type="text"
                  value={ffIgn}
                  onChange={(e) => setFfIgn(e.target.value)}
                  placeholder="যেমন: BD_KING"
                  className="w-full rounded-xl border border-white/15 bg-black/40 px-3.5 py-2.5 text-sm text-white outline-none focus:border-[#F59E0B]"
                />
              </div>
            </div>

            {error && <p className="text-xs text-rose-300">{error}</p>}

            <button
              type="button"
              disabled={submitting}
              onClick={() => void handleJoin()}
              className="kotipoti-gold-btn min-h-[46px] w-full rounded-full text-sm font-extrabold disabled:opacity-60"
            >
              {submitting ? 'জমা হচ্ছে...' : 'নিবন্ধন নিশ্চিত করুন'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
