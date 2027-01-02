import { useMemo, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  Clock,
  Copy,
  RefreshCw,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { useKotipoti } from '../../../context/KotipotiContext';
import type { CloudWalletRequest } from '../../../firebase/kotipotiSync';
import { formatBdt } from '../../../utils/kotipotiFormat';
import {
  formatWalletTimestamp,
  maskWithdrawHistoryNumber,
} from '../../../utils/referralAndWallet';

interface WalletRecordsPageProps {
  onBack: () => void;
  onOpenDeposit: () => void;
  onOpenWithdraw: () => void;
}

type DateRange = 'all' | 'today' | 'yesterday' | 'week';
type TypeFilter = 'all' | 'deposit' | 'withdraw';

function getMethodAccent(method: string): {
  bg: string;
  text: string;
  label: string;
} {
  const m = method.toLowerCase();
  if (m.includes('bkash') || m.includes('বিকাশ')) {
    return { bg: 'bg-[#FDF2F6]', text: 'text-[#C2185B]', label: 'bKash' };
  }
  if (m.includes('nagad') || m.includes('নগদ')) {
    return { bg: 'bg-[#FFF5F0]', text: 'text-[#D9480F]', label: 'Nagad' };
  }
  if (m.includes('rocket') || m.includes('রকেট')) {
    return { bg: 'bg-[#F8F0FC]', text: 'text-[#7B2CBF]', label: 'Rocket' };
  }
  if (m.includes('upay') || m.includes('উপায়')) {
    return { bg: 'bg-[#EDF7FD]', text: 'text-[#0284C7]', label: 'Upay' };
  }
  return { bg: 'bg-slate-100', text: 'text-slate-700', label: method };
}

function getStatusMeta(status: CloudWalletRequest['status']) {
  if (status === 'approved') {
    return {
      label: 'অনুমোদিত',
      textClass: 'text-emerald-700',
      Icon: CheckCircle2,
    };
  }
  if (status === 'rejected') {
    return {
      label: 'বাতিল',
      textClass: 'text-rose-600',
      Icon: XCircle,
    };
  }
  return {
    label: 'অপেক্ষমাণ',
    textClass: 'text-amber-600',
    Icon: Clock,
  };
}

function matchesDateRange(iso: string, range: DateRange, nowMs: number): boolean {
  if (range === 'all') return true;
  const ts = new Date(iso).getTime();
  if (!Number.isFinite(ts)) return true;
  const ageHours = (nowMs - ts) / 3600000;
  if (range === 'today') return ageHours <= 24;
  if (range === 'yesterday') return ageHours > 24 && ageHours <= 48;
  return ageHours <= 24 * 7;
}

function EmptyHistoryIllustration({
  hasAnyRecords,
  onShowAll,
  onOpenDeposit,
}: {
  hasAnyRecords: boolean;
  onShowAll: () => void;
  onOpenDeposit: () => void;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-200/80 bg-white px-6 py-12 text-center shadow-[0_2px_12px_rgba(15,39,68,0.04)]">
      <svg viewBox="0 0 180 130" className="h-28 w-40" aria-hidden="true">
        <rect x="44" y="18" width="92" height="92" rx="14" fill="#F1F5F9" />
        <rect x="56" y="34" width="68" height="8" rx="4" fill="#CBD5E1" />
        <rect x="56" y="50" width="48" height="6" rx="3" fill="#E2E8F0" />
        <rect x="56" y="64" width="56" height="6" rx="3" fill="#E2E8F0" />
        <circle cx="122" cy="84" r="18" fill="#E0F2FE" stroke="#0284C7" strokeWidth="2.5" />
        <path
          d="M115 84 h14 M122 77 v14"
          stroke="#0284C7"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
        <circle cx="38" cy="40" r="3" fill="#94A3B8" opacity="0.55" />
        <circle cx="144" cy="30" r="4" fill="#38BDF8" opacity="0.6" />
      </svg>
      <p className="mt-2 text-base font-extrabold text-slate-900">
        {hasAnyRecords ? 'এই ফিল্টারে কোনো রেকর্ড নেই' : 'এখনো কোনো লেনদেন নেই'}
      </p>
      <p className="mt-1 max-w-[240px] text-xs leading-relaxed text-slate-500">
        {hasAnyRecords
          ? 'অন্য তারিখ বা সব রেকর্ড নির্বাচন করে আপনার জমা ও উত্তোলন হিস্ট্রি দেখুন।'
          : 'আপনার সব ডিপোজিট এবং নিরাপদ উত্তোলন রেকর্ড এখানে সুন্দরভাবে দেখাবে।'}
      </p>
      <button
        type="button"
        onClick={hasAnyRecords ? onShowAll : onOpenDeposit}
        className="mt-4 inline-flex h-10 items-center justify-center rounded-xl bg-[#0F2744] px-5 text-xs font-bold text-white transition-transform active:scale-95"
      >
        {hasAnyRecords ? 'সব রেকর্ড দেখুন' : 'প্রথম ডিপোজিট করুন'}
      </button>
    </div>
  );
}

export function WalletRecordsPage({
  onBack,
  onOpenDeposit,
  onOpenWithdraw,
}: WalletRecordsPageProps) {
  const { walletRequests, refreshBalance } = useKotipoti();
  const [filter, setFilter] = useState<TypeFilter>('all');
  const [range, setRange] = useState<DateRange>('all');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const now = Date.now();

  const rangeScoped = useMemo(
    () => walletRequests.filter((r) => matchesDateRange(r.createdAtIso, range, now)),
    [walletRequests, range, now],
  );

  const depositCount = useMemo(
    () => rangeScoped.filter((r) => r.requestType === 'deposit').length,
    [rangeScoped],
  );
  const withdrawCount = useMemo(
    () => rangeScoped.filter((r) => r.requestType === 'withdraw').length,
    [rangeScoped],
  );

  const items = useMemo(() => {
    if (filter === 'all') return rangeScoped;
    return rangeScoped.filter((r) => r.requestType === filter);
  }, [rangeScoped, filter]);

  const summary = useMemo(() => {
    let approvedDeposit = 0;
    let approvedWithdraw = 0;
    let pendingAmount = 0;
    let pendingCount = 0;

    for (const r of rangeScoped) {
      const amt = Math.max(0, Number(r.amount) || 0);
      if (r.status === 'approved') {
        if (r.requestType === 'deposit') approvedDeposit += amt;
        else approvedWithdraw += amt;
      } else if (r.status === 'pending') {
        pendingAmount += amt;
        pendingCount += 1;
      }
    }

    return { approvedDeposit, approvedWithdraw, pendingAmount, pendingCount };
  }, [rangeScoped]);

  async function handleRefresh() {
    if (refreshing) return;
    setRefreshing(true);
    try {
      await refreshBalance();
    } finally {
      window.setTimeout(() => setRefreshing(false), 350);
    }
  }

  async function handleCopyTrx(id: string, value: string) {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1600);
    } catch {
      // Clipboard API unavailable
    }
  }

  const pageTitle =
    filter === 'withdraw'
      ? 'উত্তোলন হিস্ট্রি'
      : filter === 'deposit'
        ? 'ডিপোজিট হিস্ট্রি'
        : 'জমা ও উত্তোলন হিস্ট্রি';

  const rangeLabel =
    range === 'today'
      ? 'আজ'
      : range === 'yesterday'
        ? 'গতকাল'
        : range === 'week'
          ? 'গত ৭ দিন'
          : 'সব সময়';

  return (
    <div className="min-h-screen bg-[#F3F5F9] pb-24 text-slate-900">
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between bg-gradient-to-r from-[#C8281C] via-[#D33626] to-[#B72116] px-2 text-white shadow-sm">
        <button
          type="button"
          onClick={onBack}
          aria-label="পিছনে যান"
          className="flex h-11 w-11 items-center justify-center rounded-full transition-colors hover:bg-white/15 active:scale-95"
        >
          <ChevronLeft className="h-6 w-6 text-[#FDE68A]" />
        </button>
        <h1 className="truncate text-base font-extrabold tracking-tight">{pageTitle}</h1>
        <button
          type="button"
          onClick={() => void handleRefresh()}
          aria-label="হিস্ট্রি রিফ্রেশ করুন"
          className="flex h-11 w-11 items-center justify-center rounded-full transition-colors hover:bg-white/15 active:scale-95"
        >
          <RefreshCw className={`h-4.5 w-4.5 text-white/95 ${refreshing ? 'animate-spin' : ''}`} />
        </button>
      </header>

      <div className="mx-auto max-w-[480px] space-y-3.5 px-3 pt-3">
        {/* Luxury Navy Summary Card */}
        <section className="overflow-hidden rounded-2xl bg-gradient-to-br from-[#0F2744] via-[#15355B] to-[#0A1A2E] p-4 text-white shadow-[0_8px_28px_rgba(15,39,68,0.22)]">
          <div className="flex items-center justify-between gap-2 text-[11px] text-sky-100/80">
            <span className="font-semibold">সারসংক্ষেপ · {rangeLabel}</span>
            <span className="tabular-nums font-semibold text-white/90">
              {items.length}টি লেনদেন
            </span>
          </div>

          <div className="mt-3.5 grid grid-cols-3 divide-x divide-white/12">
            <div className="pr-2.5">
              <p className="text-[10px] font-medium text-emerald-200/85">অনুমোদিত জমা</p>
              <p className="font-mono-num mt-1 truncate text-[14px] font-extrabold text-emerald-300">
                {formatBdt(summary.approvedDeposit, false)}
              </p>
            </div>
            <div className="px-2.5">
              <p className="text-[10px] font-medium text-sky-200/85">অনুমোদিত উত্তোলন</p>
              <p className="font-mono-num mt-1 truncate text-[14px] font-extrabold text-sky-200">
                {formatBdt(summary.approvedWithdraw, false)}
              </p>
            </div>
            <div className="pl-2.5">
              <p className="text-[10px] font-medium text-amber-200/85">
                অপেক্ষমাণ ({summary.pendingCount})
              </p>
              <p className="font-mono-num mt-1 truncate text-[14px] font-extrabold text-amber-300">
                {formatBdt(summary.pendingAmount, false)}
              </p>
            </div>
          </div>

          <div className="mt-3 flex items-center gap-1.5 border-t border-white/10 pt-2.5 text-[11px] text-sky-100/80">
            <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-emerald-300" aria-hidden="true" />
            <span className="truncate">
              গোপনীয়তার জন্য উত্তোলন নম্বর হাইড রাখা হয় (যেমন: 01314×××××36)
            </span>
          </div>
        </section>

        {/* Date Range Segmented Tabs */}
        <div className="grid grid-cols-4 gap-1 rounded-xl border border-slate-200/80 bg-white p-1">
          {[
            { id: 'all', label: 'সব' },
            { id: 'today', label: 'আজ' },
            { id: 'yesterday', label: 'গতকাল' },
            { id: 'week', label: '৭ দিন' },
          ].map((t) => {
            const active = range === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setRange(t.id as DateRange)}
                className={`h-9 whitespace-nowrap rounded-lg text-xs font-bold transition-colors ${
                  active
                    ? 'bg-[#0F2744] text-white shadow-sm'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                {t.label}
              </button>
            );
          })}
        </div>

        {/* Type Filter Segmented Bar */}
        <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-slate-200/60 p-1">
          {[
            { id: 'all', label: `সব (${rangeScoped.length})` },
            { id: 'deposit', label: `ডিপোজিট (${depositCount})` },
            { id: 'withdraw', label: `উত্তোলন (${withdrawCount})` },
          ].map((t) => {
            const active = filter === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setFilter(t.id as TypeFilter)}
                className={`h-9 whitespace-nowrap rounded-lg text-xs font-bold transition-colors ${
                  active
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {t.label}
              </button>
            );
          })}
        </div>

        {/* Transaction Records */}
        {items.length === 0 ? (
          <EmptyHistoryIllustration
            hasAnyRecords={walletRequests.length > 0}
            onShowAll={() => {
              setRange('all');
              setFilter('all');
            }}
            onOpenDeposit={onOpenDeposit}
          />
        ) : (
          <div className="space-y-2.5">
            {items.map((r) => {
              const isDeposit = r.requestType === 'deposit';
              const accent = getMethodAccent(r.method);
              const statusMeta = getStatusMeta(r.status);
              const StatusIcon = statusMeta.Icon;
              const isExpanded = expandedId === r.id;
              const maskedAccount = r.accountNumber
                ? maskWithdrawHistoryNumber(r.accountNumber)
                : '';
              const formattedTime = formatWalletTimestamp(r.createdAtIso);

              return (
                <article
                  key={r.id}
                  className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_2px_10px_rgba(15,39,68,0.04)] transition-colors hover:border-slate-300"
                >
                  <button
                    type="button"
                    onClick={() => setExpandedId((prev) => (prev === r.id ? null : r.id))}
                    className="flex w-full items-center justify-between gap-3 px-3.5 py-3.5 text-left"
                    aria-expanded={isExpanded}
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <div
                        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${accent.bg} ${accent.text}`}
                      >
                        {isDeposit ? (
                          <ArrowDownLeft className="h-5 w-5" aria-hidden="true" />
                        ) : (
                          <ArrowUpRight className="h-5 w-5" aria-hidden="true" />
                        )}
                      </div>

                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 text-[13px] font-extrabold text-slate-900">
                          <span className="truncate">
                            {isDeposit ? 'ডিপোজিট' : 'উত্তোলন'}
                          </span>
                          <span className="text-slate-300" aria-hidden="true">
                            ·
                          </span>
                          <span className={`truncate font-bold ${accent.text}`}>
                            {accent.label}
                          </span>
                        </div>

                        <p className="font-mono-num mt-0.5 flex items-center gap-1 truncate text-[12px] font-semibold text-slate-700">
                          {isDeposit ? (
                            r.trxId ? (
                              <span>TrxID: {r.trxId}</span>
                            ) : (
                              <span>{maskedAccount || 'ডিপোজিট রিকোয়েস্ট'}</span>
                            )
                          ) : (
                            <>
                              <ShieldCheck
                                className="h-3.5 w-3.5 shrink-0 text-emerald-600"
                                aria-hidden="true"
                              />
                              <span className="tracking-wide">{maskedAccount || '×××××'}</span>
                            </>
                          )}
                        </p>

                        <p className="tabular-nums mt-0.5 truncate text-[10px] text-slate-400">
                          {formattedTime}
                        </p>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      <div className="text-right">
                        <p
                          className={`font-mono-num text-[14px] font-extrabold ${
                            isDeposit ? 'text-emerald-700' : 'text-slate-900'
                          }`}
                        >
                          {isDeposit ? '+' : '-'}
                          {formatBdt(r.amount, false)}
                        </p>
                        <p
                          className={`mt-0.5 inline-flex items-center justify-end gap-1 text-[11px] font-bold ${statusMeta.textClass}`}
                        >
                          <StatusIcon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          <span>{statusMeta.label}</span>
                        </p>
                      </div>
                      <ChevronDown
                        className={`h-4 w-4 text-slate-400 transition-transform duration-200 ${
                          isExpanded ? 'rotate-180' : ''
                        }`}
                        aria-hidden="true"
                      />
                    </div>
                  </button>

                  {isExpanded && (
                    <div className="border-t border-slate-100 bg-slate-50/75 px-3.5 py-3 text-xs">
                      <dl className="grid grid-cols-2 gap-x-3 gap-y-2">
                        <div>
                          <dt className="text-[10px] font-medium text-slate-400">লেনদেন আইডি</dt>
                          <dd className="font-mono-num mt-0.5 truncate font-semibold text-slate-700">
                            {r.id.slice(0, 12)}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-[10px] font-medium text-slate-400">মাধ্যম</dt>
                          <dd className="mt-0.5 font-semibold text-slate-700">{r.method}</dd>
                        </div>
                        {!isDeposit && (
                          <div className="col-span-2">
                            <dt className="text-[10px] font-medium text-slate-400">
                              উত্তোলন নম্বর (নিরাপদভাবে হাইড করা)
                            </dt>
                            <dd className="font-mono-num mt-0.5 font-bold tracking-wider text-slate-800">
                              {maskedAccount || '×××××'}
                            </dd>
                          </div>
                        )}
                        {isDeposit && r.trxId && (
                          <div className="col-span-2 flex items-center justify-between gap-2">
                            <div className="min-w-0">
                              <dt className="text-[10px] font-medium text-slate-400">
                                ট্রানজ্যাকশন আইডি (TrxID)
                              </dt>
                              <dd className="font-mono-num mt-0.5 truncate font-bold text-slate-800">
                                {r.trxId}
                              </dd>
                            </div>
                            <button
                              type="button"
                              onClick={() => void handleCopyTrx(r.id, r.trxId || '')}
                              className="inline-flex h-8 shrink-0 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 text-[11px] font-bold text-slate-700 transition-colors hover:bg-slate-100"
                            >
                              {copiedId === r.id ? (
                                <>
                                  <Check className="h-3.5 w-3.5 text-emerald-600" />
                                  কপি হয়েছে
                                </>
                              ) : (
                                <>
                                  <Copy className="h-3.5 w-3.5" />
                                  কপি
                                </>
                              )}
                            </button>
                          </div>
                        )}
                      </dl>

                      {!isDeposit && r.status === 'rejected' && (
                        <p className="mt-2.5 rounded-lg bg-emerald-50 px-2.5 py-2 text-[11px] font-semibold text-emerald-700">
                          উত্তোলন বাতিল হওয়ায় সম্পূর্ণ অর্থ আপনার ব্যালেন্সে পুনরায় যুক্ত করা হয়েছে।
                        </p>
                      )}

                      {r.adminNote && (
                        <p className="mt-2 rounded-lg bg-white px-2.5 py-2 text-[11px] text-slate-600">
                          <span className="font-bold text-slate-800">নোট: </span>
                          {r.adminNote}
                        </p>
                      )}
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* Compact Sticky Thumb-Zone Action Dock */}
      <div className="fixed bottom-0 left-1/2 z-30 w-full max-w-[480px] -translate-x-1/2 border-t border-slate-200/80 bg-white/95 px-3 py-2.5 backdrop-blur-md">
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={onOpenDeposit}
            className="flex h-11 items-center justify-center gap-1.5 rounded-xl bg-[#D33626] text-sm font-extrabold text-white shadow-sm transition-transform active:scale-[0.98]"
          >
            <ArrowDownLeft className="h-4 w-4" aria-hidden="true" />
            ডিপোজিট
          </button>
          <button
            type="button"
            onClick={onOpenWithdraw}
            className="flex h-11 items-center justify-center gap-1.5 rounded-xl bg-[#0F2744] text-sm font-extrabold text-white shadow-sm transition-transform active:scale-[0.98]"
          >
            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            উত্তোলন
          </button>
        </div>
      </div>
    </div>
  );
}
