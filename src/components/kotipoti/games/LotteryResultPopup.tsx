import { useEffect, useState } from 'react';
import { Award, Check, ShieldAlert, X } from 'lucide-react';
import { formatBdt } from '../../../utils/kotipotiFormat';

export interface LotteryReceiptData {
  won: boolean;
  gameLabel: string;
  periodId: string;
  payout: number;
  stake: number;
  chips: { label: string; colorClass: string }[];
}

export function LotteryResultPopup({
  data,
  onClose,
}: {
  data: LotteryReceiptData | null;
  onClose: () => void;
}) {
  const [autoClose, setAutoClose] = useState(true);
  const [secondsLeft, setSecondsLeft] = useState(3);

  useEffect(() => {
    if (!data) return;
    setSecondsLeft(3);
  }, [data]);

  useEffect(() => {
    if (!data || !autoClose) return;
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          onClose();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [data, autoClose, onClose]);

  if (!data) return null;

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={data.won ? 'বিজয় ফলাফল' : 'রাউন্ড ফলাফল'}
    >
      <div className="relative w-full max-w-[330px] overflow-visible">
        {/* Top Floating Emblem */}
        <div
          className={`relative z-10 mx-auto -mb-10 flex h-20 w-20 items-center justify-center rounded-full border-4 border-white shadow-2xl ${
            data.won
              ? 'bg-gradient-to-br from-[#FDE047] via-[#F97316] to-[#E11D48]'
              : 'bg-gradient-to-br from-[#64748B] via-[#3B82F6] to-[#1E3A8A]'
          }`}
        >
          {data.won ? (
            <Award className="h-10 w-10 text-white drop-shadow" aria-hidden="true" />
          ) : (
            <ShieldAlert className="h-10 w-10 text-white drop-shadow" aria-hidden="true" />
          )}
        </div>

        {/* Receipt Body */}
        <div
          className={`relative overflow-hidden rounded-3xl border-2 px-5 pb-5 pt-14 text-center shadow-2xl ${
            data.won
              ? 'border-[#FED7AA] bg-gradient-to-b from-[#FB7185] via-[#F97316] to-[#EA580C] text-white'
              : 'border-[#BFDBFE] bg-gradient-to-b from-[#94A3B8] via-[#475569] to-[#334155] text-white'
          }`}
        >
          <h3 className="text-2xl font-extrabold tracking-tight drop-shadow">
            {data.won ? 'অভিনন্দন!' : 'দুঃখিত!'}
          </h3>
          <p className="mt-0.5 text-xs font-semibold text-white/90">{data.gameLabel}</p>

          {/* Result Chips */}
          <div className="mt-4 flex flex-wrap items-center justify-center gap-1.5">
            {data.chips.map((c, idx) => (
              <span
                key={idx}
                className={`rounded-full px-3 py-1 text-[11px] font-extrabold shadow-sm ${c.colorClass}`}
              >
                {c.label}
              </span>
            ))}
          </div>

          {/* Ticket Card */}
          <div className="mt-4 rounded-2xl bg-white px-4 py-3.5 text-slate-900 shadow-inner">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
              {data.won ? 'জয় (Bonus)' : 'হার (Lose)'}
            </p>
            <p
              className={`font-mono-num mt-0.5 text-2xl font-black ${
                data.won ? 'text-[#EA580C]' : 'text-slate-600'
              }`}
            >
              {data.won ? `+${formatBdt(data.payout, false)}` : `-${formatBdt(data.stake, false)}`}
            </p>
            <div className="mt-2 border-t border-dashed border-slate-200 pt-2 text-[10px] font-semibold text-slate-500">
              পিরিয়ড: <span className="font-mono-num text-slate-800">{data.periodId}</span>
            </div>
          </div>

          {/* Auto-close checkbox */}
          <button
            type="button"
            onClick={() => setAutoClose((v) => !v)}
            className="mx-auto mt-3.5 inline-flex items-center gap-2 rounded-full bg-black/20 px-3 py-1 text-[11px] font-semibold text-white"
          >
            <span
              className={`flex h-4 w-4 items-center justify-center rounded-full border border-white/80 ${
                autoClose ? 'bg-white text-slate-900' : 'bg-transparent'
              }`}
            >
              {autoClose && <Check className="h-3 w-3" />}
            </span>
            {autoClose ? `৩ সেকেন্ডে অটো বন্ধ (${secondsLeft}s)` : 'অটো বন্ধ চালু করুন'}
          </button>
        </div>

        {/* Bottom Dismiss Button */}
        <button
          type="button"
          onClick={onClose}
          aria-label="বন্ধ করুন"
          className="mx-auto mt-4 flex h-10 w-10 items-center justify-center rounded-full border-2 border-white/75 bg-black/40 text-white hover:bg-black/70"
        >
          <X className="h-5 w-5" />
        </button>
      </div>
    </div>
  );
}
