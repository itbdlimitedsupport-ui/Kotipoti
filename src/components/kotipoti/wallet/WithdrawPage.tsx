import { useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  FileText,
  Gamepad2,
  Headphones,
  Lock,
  ShieldCheck,
  Wallet,
} from 'lucide-react';
import { useKotipoti } from '../../../context/KotipotiContext';
import { WALLET_METHODS } from '../../../data/kotipotiData';
import { formatBdt, getTurnoverStatus, sanitizeDemoAmount } from '../../../utils/kotipotiFormat';

interface WithdrawPageProps {
  onBack: () => void;
  onOpenRecords: () => void;
  onOpenDeposit: () => void;
  onOpenSecurity: () => void;
  onOpenSupport: () => void;
}

const WITHDRAW_PRESETS = [300, 500, 1000, 2000, 5000];

export function WithdrawPage({
  onBack,
  onOpenRecords,
  onOpenDeposit,
  onOpenSecurity,
  onOpenSupport,
}: WithdrawPageProps) {
  const { profile, appSettings, submitWithdrawRequest } = useKotipoti();
  const [methodId, setMethodId] = useState<'bkash' | 'nagad' | 'rocket' | 'upay'>('bkash');
  const [accountNumber, setAccountNumber] = useState<string>(profile?.boundWalletNumber ?? '');
  const [amountInput, setAmountInput] = useState<string>(String(appSettings.minWithdraw));
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const balance = profile?.demoBalance ?? 0;
  const parsedAmount = sanitizeDemoAmount(amountInput);
  const methodObj = WALLET_METHODS.find((m) => m.id === methodId) ?? WALLET_METHODS[0];
  const turnover = getTurnoverStatus(
    profile?.turnoverRequired ?? 0,
    profile?.turnoverCompleted ?? 0,
  );

  async function handleConfirmWithdraw() {
    setErrorMsg(null);
    if (!turnover.canWithdraw) {
      setErrorMsg(`উত্তোলনের আগে আরও ৳ ${turnover.remaining.toLocaleString('en-IN')} টার্নওভার সম্পন্ন করুন।`);
      return;
    }
    if (!accountNumber.trim() || accountNumber.trim().length < 8) {
      setErrorMsg('সঠিক রিসিভার ওয়ালেট নম্বর লিখুন।');
      return;
    }
    if (parsedAmount < appSettings.minWithdraw) {
      setErrorMsg(`সর্বনিম্ন উত্তোলন পরিমাণ ৳ ${appSettings.minWithdraw}`);
      return;
    }
    if (parsedAmount > balance) {
      setErrorMsg('পর্যাপ্ত ব্যালেন্স নেই!');
      return;
    }
    setSubmitting(true);
    const res = await submitWithdrawRequest({
      method: methodObj.name,
      amount: parsedAmount,
      accountNumber: accountNumber.trim(),
    });
    setSubmitting(false);
    if (!res.ok) {
      setErrorMsg(res.message);
      return;
    }
    onOpenRecords();
  }

  return (
    <div className="min-h-screen bg-[#F4F5F7] pb-44 text-slate-900">
      {/* Deep Indigo-Crimson Header */}
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between bg-[#1D3557] px-3 text-white shadow">
        <button
          type="button"
          onClick={onBack}
          aria-label="পিছনে যান"
          className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-white/15"
        >
          <ChevronLeft className="h-6 w-6 text-[#FDE68A]" />
        </button>

        <h1 className="text-base font-extrabold tracking-wide">উত্তোলন করুন</h1>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={onOpenRecords}
            aria-label="উত্তোলন রেকর্ড"
            className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-white/15"
          >
            <FileText className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={onOpenSupport}
            aria-label="সহায়তা"
            className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-white/15"
          >
            <Headphones className="h-5 w-5" />
          </button>
        </div>
      </header>

      <div className="mx-auto max-w-[480px] space-y-3 p-3">
        {/* Balance Summary Card */}
        <section className="rounded-2xl bg-gradient-to-br from-[#1D3557] via-[#224570] to-[#0F2038] p-4 text-white shadow">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-[11px] font-medium text-sky-200">বর্তমান উপলব্ধ ব্যালেন্স</p>
              <p className="font-mono-num mt-0.5 text-2xl font-extrabold text-[#FDE68A]">
                {formatBdt(balance)}
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenDeposit}
              className="rounded-full bg-white/15 px-3.5 py-1.5 text-[11px] font-bold text-white backdrop-blur hover:bg-white/25"
            >
              জমা পেজে যান
            </button>
          </div>
          <div className="mt-3 flex items-center justify-between border-t border-white/15 pt-2.5 text-[11px] text-sky-100">
            <span className="inline-flex items-center gap-1">
              <Wallet className="h-3.5 w-3.5" />
              সর্বনিম্ন উত্তোলন: ৳ {appSettings.minWithdraw}
            </span>
            <button
              type="button"
              onClick={onOpenSecurity}
              className="inline-flex items-center gap-0.5 font-bold text-[#FDE68A]"
            >
              <ShieldCheck className="h-3.5 w-3.5" /> ই-ওয়ালেট বাঁধুন
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </section>

        {/* Turnover Requirement Progress Card */}
        {turnover.required > 0 && (
          <section
            className={`space-y-2.5 rounded-2xl border p-3.5 shadow-sm ${
              turnover.canWithdraw
                ? 'border-emerald-300 bg-emerald-50'
                : 'border-amber-300 bg-amber-50'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <p className="inline-flex items-center gap-1.5 text-xs font-extrabold text-slate-900">
                <Lock className={`h-4 w-4 ${turnover.canWithdraw ? 'text-emerald-700' : 'text-amber-700'}`} />
                {turnover.canWithdraw ? 'টার্নওভার সম্পন্ন!' : 'বোনাস টার্নওভার শর্ত চলমান'}
              </p>
              <span className="font-mono-num text-xs font-extrabold text-slate-800">
                {turnover.progressPct}%
              </span>
            </div>

            <div className="h-2.5 w-full overflow-hidden rounded-full bg-white">
              <div
                className={`h-full rounded-full transition-all ${
                  turnover.canWithdraw ? 'bg-emerald-600' : 'bg-amber-500'
                }`}
                style={{ width: `${turnover.progressPct}%` }}
              />
            </div>

            <div className="grid grid-cols-3 gap-1.5 text-center text-[10px]">
              <div className="rounded-lg bg-white px-2 py-1.5">
                <p className="text-slate-500">মোট লক্ষ্য</p>
                <p className="font-mono-num font-bold text-slate-900">৳ {turnover.required.toLocaleString('en-IN')}</p>
              </div>
              <div className="rounded-lg bg-white px-2 py-1.5">
                <p className="text-slate-500">খেলা হয়েছে</p>
                <p className="font-mono-num font-bold text-emerald-700">৳ {turnover.completed.toLocaleString('en-IN')}</p>
              </div>
              <div className="rounded-lg bg-white px-2 py-1.5">
                <p className="text-slate-500">বাকি আছে</p>
                <p className="font-mono-num font-bold text-rose-600">৳ {turnover.remaining.toLocaleString('en-IN')}</p>
              </div>
            </div>

            {!turnover.canWithdraw && (
              <button
                type="button"
                onClick={onBack}
                className="inline-flex min-h-[38px] w-full items-center justify-center gap-1.5 rounded-xl bg-[#1D3557] text-xs font-bold text-white"
              >
                <Gamepad2 className="h-4 w-4" />
                গেম খেলে টার্নওভার পূরণ করুন
              </button>
            )}
          </section>
        )}

        {/* Card 1: উত্তোলনের মাধ্যম */}
        <section className="rounded-2xl bg-white p-3.5 shadow-sm">
          <h2 className="mb-3 flex items-center gap-2 text-sm font-extrabold text-slate-800">
            <span className="h-2 w-2 rounded-full bg-[#1D3557]" />
            উত্তোলনের মাধ্যম নির্বাচন করুন
          </h2>

          <div className="grid grid-cols-2 gap-2.5">
            {WALLET_METHODS.map((m) => {
              const active = methodId === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setMethodId(m.id)}
                  className={`flex min-h-[56px] items-center gap-2.5 rounded-xl border p-2.5 text-left transition-all ${
                    active
                      ? 'border-[#1D3557] bg-[#EFF6FF] shadow-[0_0_0_1px_rgba(29,53,87,0.2)]'
                      : 'border-slate-200 bg-white hover:border-slate-300'
                  }`}
                >
                  {m.badgeImg ? (
                    <img
                      src={m.badgeImg}
                      alt={m.name}
                      className="h-9 w-9 shrink-0 rounded-lg object-contain"
                    />
                  ) : (
                    <span
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-xs font-extrabold text-white"
                      style={{ backgroundColor: m.accent }}
                    >
                      {m.name.slice(0, 2).toUpperCase()}
                    </span>
                  )}
                  <div className="min-w-0">
                    <p className="truncate text-xs font-extrabold text-slate-800">{m.shortLabel}</p>
                    <p className="truncate text-[10px] text-slate-500">পার্সোনাল ওয়ালেট</p>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Card 2: রিসিভার নম্বর */}
        <section className="space-y-2.5 rounded-2xl bg-white p-3.5 shadow-sm">
          <h2 className="flex items-center gap-2 text-sm font-extrabold text-slate-800">
            <span className="h-2 w-2 rounded-full bg-[#1D3557]" />
            {methodObj.shortLabel} রিসিভার নম্বর
          </h2>
          <input
            type="tel"
            value={accountNumber}
            onChange={(e) => {
              setAccountNumber(e.target.value);
              setErrorMsg(null);
            }}
            placeholder="01XXXXXXXXX"
            className="font-mono-num w-full rounded-xl border border-slate-200 bg-[#FAFAFA] px-3.5 py-3 text-sm font-bold text-slate-900 placeholder:text-slate-400 focus:border-[#1D3557] focus:outline-none"
          />
        </section>

        {/* Card 3: উত্তোলনের পরিমাণ */}
        <section className="space-y-3 rounded-2xl bg-white p-3.5 shadow-sm">
          <h2 className="flex items-center gap-2 text-sm font-extrabold text-slate-800">
            <span className="h-2 w-2 rounded-full bg-[#1D3557]" />
            উত্তোলনের পরিমাণ
          </h2>

          <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-[#FAFAFA] px-3.5 py-2.5 focus-within:border-[#1D3557]">
            <span className="text-base font-extrabold text-slate-600">৳</span>
            <input
              type="number"
              min={appSettings.minWithdraw}
              value={amountInput}
              onChange={(e) => {
                setAmountInput(e.target.value);
                setErrorMsg(null);
              }}
              placeholder="পরিমাণ লিখুন"
              className="font-mono-num w-full bg-transparent text-base font-bold text-slate-900 placeholder:text-slate-400 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-3 gap-2">
            {WITHDRAW_PRESETS.map((amt) => (
              <button
                key={amt}
                type="button"
                onClick={() => {
                  setAmountInput(String(amt));
                  setErrorMsg(null);
                }}
                className={`font-mono-num min-h-[40px] rounded-xl border text-xs font-bold ${
                  parsedAmount === amt
                    ? 'border-[#1D3557] bg-[#EFF6FF] text-[#1D3557]'
                    : 'border-slate-200 bg-white text-slate-800'
                }`}
              >
                {amt.toLocaleString('en-IN')}
              </button>
            ))}
            <button
              type="button"
              onClick={() => {
                setAmountInput(String(Math.floor(balance)));
                setErrorMsg(null);
              }}
              className="min-h-[40px] rounded-xl border border-[#1D3557]/30 bg-sky-50 text-xs font-bold text-[#1D3557]"
            >
              সর্বোচ্চ
            </button>
          </div>

          {errorMsg && <p className="text-xs font-bold text-[#E11D48]">{errorMsg}</p>}
        </section>

        <p className="px-2 text-center text-[11px] leading-relaxed text-slate-500">
          ভার্চুয়াল পয়েন্টস উত্তোলন রিকোয়েস্ট সিমুলেশন — অ্যাডমিন অনুমোদনের পর আপনার ভার্চুয়াল ব্যালেন্স আপডেট হবে। কোনো বাস্তব অর্থ লেনদেন হয় না।
        </p>
      </div>

      {/* Sticky Bottom Confirmation Bar */}
      <div className="fixed bottom-0 left-1/2 z-30 w-full max-w-[480px] -translate-x-1/2 border-t border-slate-200 bg-white px-4 py-3 shadow-[0_-6px_24px_rgba(0,0,0,0.08)]">
        <div className="mb-2.5 flex items-center justify-between text-xs">
          <span className="text-slate-500">উত্তোলন রিকোয়েস্ট</span>
          <span className="font-mono-num text-sm font-extrabold text-[#1D3557]">
            ৳ {parsedAmount.toLocaleString('en-IN')} ({methodObj.shortLabel})
          </span>
        </div>

        <button
          type="button"
          disabled={submitting || !turnover.canWithdraw}
          onClick={() => void handleConfirmWithdraw()}
          className="min-h-[46px] w-full rounded-full bg-gradient-to-r from-[#2B598A] via-[#1D3557] to-[#11243B] text-sm font-extrabold text-white shadow-md transition-transform active:scale-[0.98] disabled:opacity-55"
        >
          {!turnover.canWithdraw
            ? `টার্নওভার বাকি ৳ ${turnover.remaining.toLocaleString('en-IN')}`
            : submitting
              ? 'জমা হচ্ছে...'
              : 'উত্তোলন নিশ্চিত করুন'}
        </button>
      </div>
    </div>
  );
}
