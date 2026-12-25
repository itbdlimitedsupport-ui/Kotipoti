import { useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  FileText,
  Flame,
  Gift,
  Headphones,
} from 'lucide-react';
import { useKotipoti } from '../../../context/KotipotiContext';
import { PRESET_AMOUNTS, WALLET_METHODS } from '../../../data/kotipotiData';
import {
  calculateBonusAndTurnover,
  getWalletTypeInfo,
  sanitizeDemoAmount,
} from '../../../utils/kotipotiFormat';

interface DepositPageProps {
  onBack: () => void;
  onOpenRecords: () => void;
  onOpenWithdraw: () => void;
  onOpenSupport: () => void;
}

const CHANNELS = [
  { id: 'ch-62', label: 'চ্যানেল - 62', note: 'দ্রুত ভেরিফিকেশন' },
  { id: 'ch-01', label: 'চ্যানেল - 01', note: 'স্ট্যান্ডার্ড' },
  { id: 'ch-39', label: 'চ্যানেল - 39', note: 'বিকল্প লাইন' },
];

export function DepositPage({
  onBack,
  onOpenRecords,
  onOpenWithdraw,
  onOpenSupport,
}: DepositPageProps) {
  const { profile, appSettings, submitDepositRequest, showToast } = useKotipoti();
  const [step, setStep] = useState<'select' | 'voucher'>('select');
  const [methodId, setMethodId] = useState<'bkash' | 'nagad' | 'rocket' | 'upay'>('bkash');
  const [channelId, setChannelId] = useState<string>('ch-62');
  const [amountInput, setAmountInput] = useState<string>('300');
  const [wantsBonus, setWantsBonus] = useState<boolean>(false);
  const [trxId, setTrxId] = useState<string>('');
  const [voucherLang, setVoucherLang] = useState<'bn' | 'en'>('bn');
  const [copied, setCopied] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const parsedAmount = sanitizeDemoAmount(amountInput);
  const canUseBonus =
    !profile?.hasUsedFirstDepositBonus && appSettings.firstDepositBonusPercent > 0;
  const bonusCalc = calculateBonusAndTurnover({
    depositAmount: parsedAmount,
    wantsBonus: canUseBonus && wantsBonus,
    bonusPercent: appSettings.firstDepositBonusPercent,
    turnoverMultiplier: appSettings.turnoverMultiplier,
    alreadyUsed: Boolean(profile?.hasUsedFirstDepositBonus),
  });
  const methodObj = WALLET_METHODS.find((m) => m.id === methodId) ?? WALLET_METHODS[0];
  const channelNumber =
    methodId === 'bkash'
      ? appSettings.bkashNumber
      : methodId === 'nagad'
        ? appSettings.nagadNumber
        : methodId === 'rocket'
          ? appSettings.rocketNumber
          : appSettings.upayNumber;
  const channelType =
    methodId === 'bkash'
      ? appSettings.bkashType
      : methodId === 'nagad'
        ? appSettings.nagadType
        : methodId === 'rocket'
          ? appSettings.rocketType
          : appSettings.upayType;
  const typeInfo = getWalletTypeInfo(methodObj.name, channelType);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(channelNumber);
      setCopied(true);
      showToast(`${methodObj.name} নম্বর কপি হয়েছে!`);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      showToast(channelNumber);
    }
  }

  function handleGoToVoucher() {
    setErrorMsg(null);
    if (parsedAmount < appSettings.minDeposit || parsedAmount > appSettings.maxDeposit) {
      setErrorMsg(
        `পরিমাণ ৳ ${appSettings.minDeposit} থেকে ৳ ${appSettings.maxDeposit.toLocaleString('en-IN')} এর মধ্যে হতে হবে।`,
      );
      return;
    }
    setStep('voucher');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function handleConfirmVoucher() {
    setErrorMsg(null);
    if (!trxId.trim() || trxId.trim().length < 4) {
      setErrorMsg(
        voucherLang === 'bn'
          ? 'TrxID অবশ্যই পূরণ করতে হবে!'
          : 'Please enter a valid TrxID / Reference ID!',
      );
      return;
    }
    setSubmitting(true);
    const res = await submitDepositRequest({
      method: methodObj.name,
      amount: parsedAmount,
      trxId: trxId.trim(),
      wantsBonus: canUseBonus && wantsBonus,
    });
    setSubmitting(false);
    if (!res.ok) {
      setErrorMsg(res.message);
      return;
    }
    setTrxId('');
    setStep('select');
    onOpenRecords();
  }

  /* ───────────── Step 2: Voucher / TrxID Page (matching reference PAY SERVICE photos) ───────────── */
  if (step === 'voucher') {
    const isBn = voucherLang === 'bn';
    const providerBg =
      methodId === 'bkash'
        ? 'bg-[#E2136E]'
        : methodId === 'nagad'
          ? 'bg-[#E85234]'
          : methodId === 'rocket'
            ? 'bg-[#8C3494]'
            : 'bg-[#0066B3]';

    return (
      <div className="min-h-screen bg-[#FFFFFF] text-slate-900">
        {/* Deep Emerald Green Top Bar */}
        <header className="bg-[#0B663A] px-4 py-4 text-white shadow-md">
          <div className="flex items-start justify-between gap-2">
            <div className="space-y-1">
              <p className="font-mono-num text-2xl font-extrabold tracking-tight">
                BDT {parsedAmount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </p>
              <p className="text-xs font-medium text-emerald-100">
                {bonusCalc.bonusAmount > 0
                  ? isBn
                    ? `বোনাস: +৳ ${bonusCalc.bonusAmount.toLocaleString('en-IN')} · মোট পাবেন: ৳ ${bonusCalc.totalCredit.toLocaleString('en-IN')}`
                    : `Bonus: +৳ ${bonusCalc.bonusAmount.toLocaleString('en-IN')} · Total: ৳ ${bonusCalc.totalCredit.toLocaleString('en-IN')}`
                  : isBn
                    ? 'কম বা বেশি পরিমাণ লিখবেন না'
                    : 'Enter the exact requested amount'}
              </p>
            </div>

            <div className="flex flex-col items-end gap-2">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setStep('select')}
                  className="rounded-full border border-white/30 bg-white/15 px-3 py-1 text-[11px] font-bold text-white"
                >
                  {isBn ? 'বাতিল করুন' : 'Cancel'}
                </button>
              </div>
              <div className="inline-flex overflow-hidden rounded-full border border-white/40 bg-white/15 text-[10px] font-bold">
                <button
                  type="button"
                  onClick={() => setVoucherLang('en')}
                  className={`px-2.5 py-0.5 ${!isBn ? 'bg-white text-[#0B663A]' : 'text-white'}`}
                >
                  EN
                </button>
                <button
                  type="button"
                  onClick={() => setVoucherLang('bn')}
                  className={`px-2.5 py-0.5 ${isBn ? 'bg-white text-[#0B663A]' : 'text-white'}`}
                >
                  বাং
                </button>
              </div>
            </div>
          </div>
        </header>

        {/* Body */}
        <div className="mx-auto max-w-[460px] space-y-5 px-4 py-5">
          {/* Red Warning Line */}
          <p className="text-sm font-bold leading-relaxed text-[#E11D48]">
            {isBn
              ? `আপনি যদি টাকার পরিমাণ পরিবর্তন করেন (BDT ${parsedAmount.toLocaleString('en-IN')}), রিকোয়েস্টটি বাতিল হতে পারে।`
              : `If you change the amount (BDT ${parsedAmount.toLocaleString('en-IN')}), your request may be rejected.`}
          </p>

          {/* Colored Provider Banner Card */}
          <div className={`flex items-center gap-3.5 rounded-xl px-4 py-3.5 text-white shadow-md ${providerBg}`}>
            <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full bg-white p-1 shadow">
              {methodObj.badgeImg ? (
                <img
                  src={methodObj.badgeImg}
                  alt={methodObj.name}
                  className="h-full w-full rounded-full object-contain"
                />
              ) : (
                <span className="text-sm font-extrabold" style={{ color: methodObj.accent }}>
                  {methodObj.shortLabel.slice(0, 2).toUpperCase()}
                </span>
              )}
            </div>
            <div>
              <p className="text-lg font-extrabold tracking-wide uppercase">
                {methodObj.name} {isBn ? typeInfo.actionBn : typeInfo.actionEn}
              </p>
              <p className="text-[11px] font-semibold opacity-95">
                {isBn ? `${typeInfo.labelBn} · অবশ্যই ${typeInfo.actionBn} করবেন` : `${typeInfo.labelEn} · Use ${typeInfo.actionEn}`}
              </p>
            </div>
          </div>

          {/* Wallet No Section */}
          <div className="space-y-2">
            <p className="text-base font-extrabold text-slate-900">
              Wallet No<span className="text-[#E11D48]">*</span>
            </p>
            <div className="rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2.5">
              <p className="text-xs font-extrabold text-amber-950">
                {isBn ? typeInfo.instructionBn : typeInfo.instructionEn}
              </p>
            </div>

            <div className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-[#F3F4F6] px-4 py-3.5">
              <span className="font-mono-num text-lg font-bold tracking-wider text-slate-900">
                {channelNumber}
              </span>
              <button
                type="button"
                onClick={() => void handleCopy()}
                aria-label="নম্বর কপি করুন"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-[#0B663A] transition-colors hover:bg-emerald-100"
              >
                {copied ? <Check className="h-5 w-5" /> : <Copy className="h-5 w-5" />}
              </button>
            </div>
          </div>

          {/* TrxID Field */}
          <div className="space-y-2">
            <label htmlFor="voucher-trx-input" className="block text-sm font-extrabold text-slate-900">
              {isBn ? `${typeInfo.trxLabelBn} ` : `${typeInfo.trxLabelEn} `}
              <span className="text-[#E11D48]">{isBn ? '(প্রয়োজন)' : '(Required)'}</span>
            </label>
            <input
              id="voucher-trx-input"
              type="text"
              value={trxId}
              onChange={(e) => setTrxId(e.target.value)}
              placeholder={isBn ? 'TrxID অবশ্যই পূরণ করতে হবে!' : 'Enter TrxID reference code'}
              className="w-full rounded-xl border-2 border-[#E11D48] bg-white px-4 py-3.5 text-sm font-semibold text-slate-900 placeholder:text-slate-400 focus:border-[#0B663A] focus:outline-none"
            />
            {errorMsg && <p className="text-xs font-bold text-[#E11D48]">{errorMsg}</p>}
          </div>

          {/* Confirm Button */}
          <div className="pt-1 text-center">
            <button
              type="button"
              disabled={submitting}
              onClick={() => void handleConfirmVoucher()}
              className="min-h-[46px] min-w-[160px] rounded-xl border border-slate-300 bg-white px-8 py-2.5 text-sm font-extrabold text-slate-800 shadow-sm transition-colors hover:border-[#0B663A] hover:bg-emerald-50 hover:text-[#0B663A] disabled:opacity-50"
            >
              {submitting ? (isBn ? 'জমা হচ্ছে...' : 'Submitting...') : isBn ? 'নিশ্চিত' : 'Confirm'}
            </button>
          </div>

          {/* Bottom Caution Note */}
          <div className="space-y-1 border-t border-slate-200 pt-4 text-xs leading-relaxed">
            <p className="font-extrabold text-slate-900">{isBn ? 'সতর্কতাঃ' : 'Notice:'}</p>
            <p className="font-semibold text-[#E11D48]">
              {isBn
                ? `সঠিক পরিমাণ (৳ ${parsedAmount.toLocaleString('en-IN')}) দিয়ে ${typeInfo.actionBn} করে TrxID সাবমিট করুন।`
                : `Use ${typeInfo.actionEn} with the exact amount (BDT ${parsedAmount.toLocaleString('en-IN')}) and submit the TrxID.`}
            </p>
            <p className="text-slate-500">
              {isBn
                ? 'লেনদেন আইডি জমা দেওয়ার পর অ্যাডমিন প্যানেল থেকে যাচাই করে ব্যালেন্স আপডেট করা হবে।'
                : 'After submitting a reference ID, Admin can review and update virtual balance.'}
            </p>
          </div>
        </div>
      </div>
    );
  }

  /* ───────────── Step 1: Deposit Mode / Channel / Amount Page (matching Screenshot_220528) ───────────── */
  return (
    <div className="min-h-screen bg-[#F4F5F7] pb-36 text-slate-900">
      {/* Crisp Crimson Header */}
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between bg-[#D33626] px-3 text-white shadow">
        <button
          type="button"
          onClick={onBack}
          aria-label="পিছনে যান"
          className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-white/15"
        >
          <ChevronLeft className="h-6 w-6 text-[#FDE68A]" />
        </button>

        <h1 className="text-base font-extrabold tracking-wide">জমা দিন</h1>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={onOpenRecords}
            aria-label="জমা রেকর্ড"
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
        {/* Card 1: আমানতের মোড (Method Grid with official Nagad & bKash logos) */}
        <section className="rounded-2xl bg-white p-3.5 shadow-sm">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-sm font-extrabold text-slate-800">
              <span className="h-2 w-2 rounded-full bg-[#D33626]" />
              আমানতের মোড
            </h2>
            <button
              type="button"
              onClick={onOpenWithdraw}
              className="inline-flex items-center gap-0.5 rounded-full border border-[#D33626]/30 bg-rose-50 px-2.5 py-0.5 text-[11px] font-bold text-[#D33626]"
            >
              উত্তোলন <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
            {WALLET_METHODS.map((m) => {
              const active = methodId === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setMethodId(m.id)}
                  className={`flex min-h-[58px] items-center gap-2.5 rounded-xl border p-2.5 text-left transition-all ${
                    active
                      ? 'border-[#D33626] bg-[#FFF5F5] shadow-[0_0_0_1px_rgba(211,54,38,0.2)]'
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
                    <p className="truncate text-[10px] font-semibold text-rose-600">
                      {getWalletTypeInfo(
                        m.name,
                        m.id === 'bkash'
                          ? appSettings.bkashType
                          : m.id === 'nagad'
                            ? appSettings.nagadType
                            : m.id === 'rocket'
                              ? appSettings.rocketType
                              : appSettings.upayType,
                      ).actionBn}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Card 2: পেমেন্ট চ্যানেল */}
        <section className="rounded-2xl bg-white p-3.5 shadow-sm">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-sm font-extrabold text-slate-800">
              <span className="h-2 w-2 rounded-full bg-[#D33626]" />
              পেমেন্ট চ্যানেল
            </h2>
            <span className="rounded-full border border-[#D33626]/25 bg-rose-50 px-2.5 py-0.5 text-[10px] font-bold text-[#D33626]">
              ভার্চুয়াল রিকোয়েস্ট
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2">
            {CHANNELS.map((ch) => {
              const active = channelId === ch.id;
              return (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => setChannelId(ch.id)}
                  className={`rounded-xl border p-2.5 text-center transition-all ${
                    active
                      ? 'border-[#D33626] bg-[#FFF5F5]'
                      : 'border-slate-200 bg-white hover:border-slate-300'
                  }`}
                >
                  <p className="flex items-center justify-center gap-1 text-[11px] font-extrabold text-slate-800">
                    <Flame className="h-3.5 w-3.5 text-[#E11D48]" />
                    {ch.label}
                  </p>
                  <p className="mt-1 truncate text-[9px] text-slate-500">
                    ৳{appSettings.minDeposit} - ৳{appSettings.maxDeposit.toLocaleString('en-IN')}
                  </p>
                </button>
              );
            })}
          </div>
        </section>

        {/* Card 3: জমা পরিমাণ */}
        <section className="space-y-3 rounded-2xl bg-white p-3.5 shadow-sm">
          <h2 className="flex items-center gap-2 text-sm font-extrabold text-slate-800">
            <span className="h-2 w-2 rounded-full bg-[#D33626]" />
            জমা পরিমাণ
          </h2>

          <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-[#FAFAFA] px-3.5 py-2.5 focus-within:border-[#D33626]">
            <span className="text-base font-extrabold text-slate-600">৳</span>
            <input
              type="number"
              min={appSettings.minDeposit}
              max={appSettings.maxDeposit}
              value={amountInput}
              onChange={(e) => {
                setAmountInput(e.target.value);
                setErrorMsg(null);
              }}
              placeholder="পরিমাণ লিখুন"
              className="font-mono-num w-full bg-transparent text-base font-bold text-slate-900 placeholder:text-slate-400 focus:outline-none"
            />
          </div>

          <p className="text-xs font-medium text-slate-500">
            সীমা: ৳ {appSettings.minDeposit.toLocaleString('en-IN')} - ৳ {appSettings.maxDeposit.toLocaleString('en-IN')}
          </p>

          <div className="grid grid-cols-4 gap-2">
            {PRESET_AMOUNTS.map((amt) => {
              const active = parsedAmount === amt;
              return (
                <button
                  key={amt}
                  type="button"
                  onClick={() => {
                    setAmountInput(String(amt));
                    setErrorMsg(null);
                  }}
                  className={`font-mono-num min-h-[42px] rounded-xl border text-sm font-bold transition-all ${
                    active
                      ? 'border-[#D33626] bg-[#FFF5F5] text-[#D33626]'
                      : 'border-slate-200 bg-white text-slate-800 hover:border-slate-300'
                  }`}
                >
                  {amt.toLocaleString('en-IN')}
                </button>
              );
            })}
          </div>

          {errorMsg && <p className="text-xs font-bold text-[#E11D48]">{errorMsg}</p>}
        </section>

        {/* Card 4: First Deposit 68% Bonus Opt-In / Opt-Out */}
        {canUseBonus && (
          <section className="space-y-2.5 rounded-2xl border border-amber-300 bg-gradient-to-br from-[#FFFBEB] via-white to-[#ECFDF5] p-3.5 shadow-sm">
            <div className="flex items-center justify-between gap-2">
              <h2 className="flex items-center gap-1.5 text-sm font-extrabold text-slate-900">
                <Gift className="h-4 w-4 text-[#D33626]" />
                প্রথম ডিপোজিট {appSettings.firstDepositBonusPercent}% বোনাস
              </h2>
              <span className="rounded-full bg-emerald-600 px-2 py-0.5 text-[10px] font-bold text-white">
                ঐচ্ছিক
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setWantsBonus(true)}
                className={`rounded-xl border p-2.5 text-left transition-all ${
                  wantsBonus
                    ? 'border-[#0B663A] bg-emerald-50 ring-1 ring-[#0B663A]/30'
                    : 'border-slate-200 bg-white'
                }`}
              >
                <p className="text-xs font-extrabold text-[#0B663A]">
                  {appSettings.firstDepositBonusPercent}% বোনাস নিন
                </p>
                <p className="mt-0.5 text-[10px] text-slate-600">
                  টার্নওভার: ডিপোজিট 1× + বোনাসের {appSettings.turnoverMultiplier}×
                </p>
              </button>

              <button
                type="button"
                onClick={() => setWantsBonus(false)}
                className={`rounded-xl border p-2.5 text-left transition-all ${
                  !wantsBonus
                    ? 'border-[#D33626] bg-rose-50 ring-1 ring-[#D33626]/25'
                    : 'border-slate-200 bg-white'
                }`}
              >
                <p className="text-xs font-extrabold text-slate-900">বোনাস ছাড়া জমা</p>
                <p className="mt-0.5 text-[10px] text-slate-600">টার্নওভার: 1× (ডিপোজিট সমপরিমাণ)</p>
              </button>
            </div>

            {wantsBonus && bonusCalc.bonusAmount > 0 ? (
              <div className="space-y-1 rounded-xl border border-emerald-200 bg-white/90 p-2.5 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-600">ডিপোজিট:</span>
                  <span className="font-mono-num font-bold text-slate-900">৳ {parsedAmount.toLocaleString('en-IN')}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">বোনাস ({appSettings.firstDepositBonusPercent}%):</span>
                  <span className="font-mono-num font-bold text-emerald-700">+৳ {bonusCalc.bonusAmount.toLocaleString('en-IN')}</span>
                </div>
                <div className="flex justify-between border-t border-slate-100 pt-1">
                  <span className="font-bold text-slate-800">মোট পাবেন:</span>
                  <span className="font-mono-num font-extrabold text-[#0B663A]">৳ {bonusCalc.totalCredit.toLocaleString('en-IN')}</span>
                </div>
                <p className="mt-1 rounded-lg bg-amber-50 px-2 py-1 text-[10px] font-semibold text-amber-900">
                  শর্ত: মোট ৳ {bonusCalc.turnoverAdded.toLocaleString('en-IN')} টাকার গেম খেলার পর উত্তোলন করা যাবে (ডিপোজিট 1× + বোনাস {appSettings.turnoverMultiplier}×)।
                </p>
              </div>
            ) : (
              <p className="text-[11px] leading-relaxed text-slate-600">
                সাধারণ ডিপোজিটে যত টাকা জমা করবেন (৳ {parsedAmount.toLocaleString('en-IN')}), ঠিক তত টাকার (1×) গেম খেললেই উত্তোলন করতে পারবেন।
              </p>
            )}
          </section>
        )}

        <p className="px-2 text-center text-[11px] leading-relaxed text-slate-500">
          দ্রষ্টব্য: এটি অ্যাডমিন-ভেরিফাইড ভার্চুয়াল পয়েন্টস রিকোয়েস্ট সিস্টেম। কোনো বাস্তব অর্থ লেনদেন হয় না।
        </p>
      </div>

      {/* Sticky Bottom Summary & Confirm Bar */}
      <div className="fixed bottom-0 left-1/2 z-30 w-full max-w-[480px] -translate-x-1/2 border-t border-slate-200 bg-white px-4 py-3 shadow-[0_-6px_24px_rgba(0,0,0,0.08)]">
        <div className="mb-2.5 grid grid-cols-3 items-center text-center text-xs">
          <div className="border-r border-slate-200">
            <p className="text-[10px] text-slate-500">জমা দিন</p>
            <p className="font-mono-num font-extrabold text-slate-900">
              ৳ {parsedAmount.toLocaleString('en-IN')}
            </p>
          </div>
          <div className="border-r border-slate-200">
            <p className="text-[10px] text-slate-500">পান{bonusCalc.bonusAmount > 0 ? ' (বোনাসসহ)' : ''}</p>
            <p className="font-mono-num font-extrabold text-[#0B663A]">
              ৳ {bonusCalc.totalCredit.toLocaleString('en-IN')}
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenRecords}
            className="inline-flex items-center justify-center gap-0.5 text-xs font-bold text-[#D33626]"
          >
            বিস্তারিত <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <button
          type="button"
          onClick={handleGoToVoucher}
          className="min-h-[46px] w-full rounded-full bg-gradient-to-r from-[#FF7B8E] via-[#F2506A] to-[#D33626] text-sm font-extrabold text-white shadow-md transition-transform active:scale-[0.98]"
        >
          ডিপোজিট নিশ্চিত করুন
        </button>
      </div>
    </div>
  );
}
