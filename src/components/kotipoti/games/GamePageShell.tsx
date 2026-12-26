import type { ReactNode } from 'react';
import { ArrowLeft, Info, Wallet } from 'lucide-react';
import { useKotipoti } from '../../../context/KotipotiContext';
import { formatBdt } from '../../../utils/kotipotiFormat';

export const GAME_CHIPS = [10, 50, 100, 500, 1000];

interface GamePageShellProps {
  title: string;
  subtitle: string;
  engineBadge: string;
  accentGradient: string;
  artwork?: string;
  onBackHome: () => void;
  onOpenWallet: () => void;
  children: ReactNode;
}

export function GamePageShell({
  title,
  subtitle,
  engineBadge,
  accentGradient,
  artwork,
  onBackHome,
  onOpenWallet,
  children,
}: GamePageShellProps) {
  const { profile } = useKotipoti();
  const balance = profile?.demoBalance ?? 0;

  return (
    <div className="space-y-4 pb-8">
      {/* Bespoke Game Top Bar */}
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBackHome}
          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3.5 text-xs font-bold text-slate-100 transition-colors hover:bg-white/10"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          হোম
        </button>

        <div className="flex items-center gap-2">
          <span className="font-mono-num rounded-full border border-[#F59E0B]/35 bg-[#191436] px-3 py-1.5 text-xs font-bold text-[#FDE68A]">
            {formatBdt(balance)}
          </span>
          <button
            type="button"
            onClick={onOpenWallet}
            className="kotipoti-gold-btn inline-flex min-h-[34px] items-center gap-1 rounded-full px-3 text-[11px] font-bold"
          >
            <Wallet className="h-3.5 w-3.5" aria-hidden="true" />
            জমা
          </button>
        </div>
      </div>

      {/* Dedicated Hero Header */}
      <div
        className={`relative overflow-hidden rounded-3xl border border-white/15 bg-gradient-to-br ${accentGradient} p-4 shadow-xl`}
      >
        {artwork && (
          <img
            src={artwork}
            alt=""
            className="pointer-events-none absolute right-0 top-0 h-full w-32 object-cover opacity-25 [mask-image:linear-gradient(to_left,black_15%,transparent)]"
          />
        )}
        <div className="relative space-y-1">
          <span className="inline-block rounded-full border border-white/20 bg-black/45 px-2.5 py-0.5 text-[10px] font-semibold text-[#22D3EE]">
            {engineBadge}
          </span>
          <h1 className="kotipoti-gold-text max-w-[78%] text-xl font-extrabold leading-snug drop-shadow">{title}</h1>
          <p className="max-w-[76%] text-[11px] leading-relaxed text-slate-100/95">{subtitle}</p>
        </div>
      </div>

      {/* Low Balance Hint */}
      {balance <= 0 && (
        <div className="flex items-center justify-between gap-2 rounded-2xl border border-amber-400/35 bg-amber-500/10 p-3 text-[11px] text-amber-100">
          <span className="flex items-center gap-2">
            <Info className="h-4 w-4 shrink-0 text-[#FDE68A]" aria-hidden="true" />
            খেলতে হলে জমা সেন্টার থেকে ভার্চুয়াল পয়েন্টস রিকোয়েস্ট পাঠান।
          </span>
          <button
            type="button"
            onClick={onOpenWallet}
            className="shrink-0 rounded-full bg-amber-400 px-3 py-1 text-[10px] font-bold text-[#090B16]"
          >
            জমা দিন
          </button>
        </div>
      )}

      {children}

      {/* Honest Virtual Points Footnote */}
      <p className="text-center text-[10px] leading-relaxed text-slate-400">
        ভার্চুয়াল পয়েন্টস ফ্রি-টু-প্লে সিমুলেশন — কোনো বাস্তব অর্থ লেনদেন হয় না।
      </p>
    </div>
  );
}

export function ChipSelector({
  stake,
  onChange,
  disabled = false,
}: {
  stake: number;
  onChange: (next: number) => void;
  disabled?: boolean;
}) {
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between text-xs">
        <span className="font-semibold text-slate-300">ভার্চুয়াল স্টেক নির্বাচন করুন</span>
        <span className="font-mono-num font-bold text-[#FDE68A]">{formatBdt(stake, false)}</span>
      </div>
      <div className="grid grid-cols-5 gap-1.5">
        {GAME_CHIPS.map((c) => (
          <button
            key={c}
            type="button"
            disabled={disabled}
            onClick={() => onChange(c)}
            className={`font-mono-num min-h-[38px] rounded-xl border text-xs font-bold transition-all disabled:opacity-50 ${
              stake === c
                ? 'border-[#F59E0B] bg-[#F59E0B]/25 text-[#FDE68A] shadow-[0_0_12px_rgba(245,158,11,0.2)]'
                : 'border-white/10 bg-black/35 text-slate-300 hover:border-white/25'
            }`}
          >
            ৳{c}
          </button>
        ))}
      </div>
    </div>
  );
}

export function GameHistoryList({ gameId }: { gameId: string }) {
  const { playHistory } = useKotipoti();
  const rows = playHistory.filter((h) => h.gameId === gameId).slice(0, 8);

  return (
    <section className="kotipoti-glass space-y-2 rounded-2xl p-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xs font-bold text-white">সাম্প্রতিক রাউন্ড রেকর্ড</h2>
        <span className="text-[10px] text-slate-400">{rows.length} টি</span>
      </div>
      {rows.length === 0 ? (
        <p className="py-4 text-center text-[11px] text-slate-400">
          এই গেমে এখনো কোনো রাউন্ড খেলা হয়নি।
        </p>
      ) : (
        <div className="divide-y divide-white/10">
          {rows.map((r) => (
            <div key={r.id} className="flex items-center justify-between gap-2 py-2 text-[11px]">
              <div className="min-w-0">
                <p className="truncate font-semibold text-slate-100">{r.selection}</p>
                <p className="truncate text-[10px] text-slate-400">{r.outcome}</p>
              </div>
              <div className="shrink-0 text-right font-mono-num">
                <p className="text-[10px] text-slate-400">স্টেক {formatBdt(r.stake, false)}</p>
                <p
                  className={`font-bold ${
                    r.status === 'won'
                      ? 'text-emerald-300'
                      : r.status === 'pending'
                        ? 'text-amber-300'
                        : 'text-rose-300'
                  }`}
                >
                  {r.status === 'won'
                    ? `+${formatBdt(r.payout, false)}`
                    : r.status === 'pending'
                      ? 'অপেক্ষমাণ'
                      : 'জয় হয়নি'}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
