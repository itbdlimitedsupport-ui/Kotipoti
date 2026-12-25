import { useState } from 'react';
import { ArrowDownLeft, ArrowUpRight, ChevronLeft } from 'lucide-react';
import { useKotipoti } from '../../../context/KotipotiContext';
import { formatBdt } from '../../../utils/kotipotiFormat';

interface WalletRecordsPageProps {
  onBack: () => void;
  onOpenDeposit: () => void;
  onOpenWithdraw: () => void;
}

function EmptyInboxIllustration() {
  return (
    <div className="flex flex-col items-center justify-center py-14 text-center">
      <svg viewBox="0 0 180 140" className="h-32 w-40" aria-hidden="true">
        <path
          d="M52 78 L128 78 L142 122 L38 122 Z"
          fill="none"
          stroke="#0EA5E9"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
        <path
          d="M52 78 L66 100 L114 100 L128 78"
          fill="none"
          stroke="#0EA5E9"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
        <path
          d="M78 72 C74 58 84 48 96 52 C108 56 104 42 118 34"
          fill="none"
          stroke="#38BDF8"
          strokeWidth="2"
          strokeDasharray="4 4"
        />
        <path
          d="M110 34 L144 20 L132 50 L123 39 Z"
          fill="#E0F2FE"
          stroke="#0EA5E9"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        <circle cx="48" cy="48" r="2.5" fill="#38BDF8" />
        <circle cx="148" cy="64" r="3" fill="#0EA5E9" />
        <path d="M74 30 l3 6 6 1 -5 4 1 6 -5 -3 -5 3 1 -6 -5 -4 6 -1 z" fill="#38BDF8" />
        <path d="M150 40 l2 4 4 1 -3 3 1 4 -4 -2 -4 2 1 -4 -3 -3 4 -1 z" fill="#0EA5E9" />
      </svg>
      <p className="mt-1 text-base font-bold text-[#0EA5E9]">কোন ডেটা নেই</p>
      <p className="mt-1 text-[11px] text-slate-400">আপনার জমা ও উত্তোলন রেকর্ড এখানে দেখাবে।</p>
    </div>
  );
}

export function WalletRecordsPage({
  onBack,
  onOpenDeposit,
  onOpenWithdraw,
}: WalletRecordsPageProps) {
  const { walletRequests } = useKotipoti();
  const [filter, setFilter] = useState<'all' | 'deposit' | 'withdraw'>('all');
  const [range, setRange] = useState<'today' | 'yesterday' | 'week'>('today');

  const now = Date.now();
  const items = walletRequests.filter((r) => {
    if (filter !== 'all' && r.requestType !== filter) return false;
    const ts = new Date(r.createdAtIso).getTime();
    if (!Number.isFinite(ts)) return true;
    const ageHours = (now - ts) / 3600000;
    if (range === 'today') return ageHours <= 24;
    if (range === 'yesterday') return ageHours > 24 && ageHours <= 48;
    return ageHours <= 24 * 7;
  });

  return (
    <div className="min-h-screen bg-[#F4F5F7] pb-16 text-slate-900">
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between bg-[#D33626] px-3 text-white shadow">
        <button
          type="button"
          onClick={onBack}
          aria-label="পিছনে যান"
          className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-white/15"
        >
          <ChevronLeft className="h-6 w-6 text-[#FDE68A]" />
        </button>
        <h1 className="text-base font-extrabold">
          {filter === 'withdraw' ? 'উত্তোলন রেকর্ড' : filter === 'deposit' ? 'জমা রেকর্ড' : 'জমা ও উত্তোলন রেকর্ড'}
        </h1>
        <span className="w-9" />
      </header>

      {/* Date tabs matching attached reference */}
      <div className="grid grid-cols-3 border-b border-slate-200 bg-white text-center text-xs font-bold">
        {[
          { id: 'today', label: 'আজ' },
          { id: 'yesterday', label: 'গতকাল' },
          { id: 'week', label: '7 দিন' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setRange(t.id as typeof range)}
            className={`relative py-3 transition-colors ${
              range === t.id ? 'text-[#0EA5E9]' : 'text-slate-600'
            }`}
          >
            {t.label}
            {range === t.id && (
              <span className="absolute bottom-0 left-1/4 right-1/4 h-[3px] rounded-full bg-[#0EA5E9]" />
            )}
          </button>
        ))}
      </div>

      <div className="mx-auto max-w-[480px] space-y-3 p-3">
        {/* Filter chips + quick shortcuts */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            {[
              { id: 'all', label: 'সব' },
              { id: 'deposit', label: 'ডিপোজিট' },
              { id: 'withdraw', label: 'উত্তোলন' },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setFilter(t.id as typeof filter)}
                className={`rounded-lg border px-3 py-1.5 text-xs font-bold transition-colors ${
                  filter === t.id
                    ? 'border-[#0EA5E9] bg-sky-50 text-[#0284C7]'
                    : 'border-slate-200 bg-white text-slate-600'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onOpenDeposit}
              className="rounded-lg bg-[#D33626] px-2.5 py-1.5 text-[11px] font-bold text-white"
            >
              + জমা
            </button>
            <button
              type="button"
              onClick={onOpenWithdraw}
              className="rounded-lg bg-[#1D3557] px-2.5 py-1.5 text-[11px] font-bold text-white"
            >
              ↑ উত্তোলন
            </button>
          </div>
        </div>

        {/* List / Reference Empty State */}
        <div className="divide-y divide-slate-100 overflow-hidden rounded-2xl bg-white shadow-sm">
          {items.length === 0 ? (
            <EmptyInboxIllustration />
          ) : (
            items.map((r) => (
              <div key={r.id} className="flex items-center justify-between gap-3 p-3.5">
                <div className="flex min-w-0 items-start gap-2.5">
                  <div
                    className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                      r.requestType === 'deposit'
                        ? 'bg-emerald-50 text-emerald-600'
                        : 'bg-sky-50 text-[#1D3557]'
                    }`}
                  >
                    {r.requestType === 'deposit' ? (
                      <ArrowDownLeft className="h-4.5 w-4.5" />
                    ) : (
                      <ArrowUpRight className="h-4.5 w-4.5" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-xs font-extrabold text-slate-900">
                      {r.requestType === 'deposit' ? 'ডিপোজিট' : 'উত্তোলন'} · {r.method}
                    </p>
                    <p className="truncate text-[10px] text-slate-500">
                      {r.trxId ? `TrxID: ${r.trxId}` : r.accountNumber || ''} ·{' '}
                      {new Date(r.createdAtIso).toLocaleDateString()}
                    </p>
                  </div>
                </div>
                <div className="shrink-0 text-right">
                  <p className="font-mono-num text-sm font-extrabold text-slate-900">
                    {formatBdt(r.amount, false)}
                  </p>
                  <span
                    className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      r.status === 'approved'
                        ? 'bg-emerald-100 text-emerald-700'
                        : r.status === 'rejected'
                          ? 'bg-rose-100 text-rose-700'
                          : 'bg-amber-100 text-amber-700'
                    }`}
                  >
                    {r.status === 'approved'
                      ? 'অনুমোদিত'
                      : r.status === 'rejected'
                        ? 'বাতিল'
                        : 'অপেক্ষমাণ'}
                  </span>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
