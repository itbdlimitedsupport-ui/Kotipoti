import { useMemo, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronUp,
  ClipboardCheck,
  Copy,
  Gift,
} from 'lucide-react';
import { useKotipoti } from '../../../context/KotipotiContext';
import { WALLET_METHODS } from '../../../data/kotipotiData';
import {
  calculateBonusAndTurnover,
  getWalletTypeInfo,
  sanitizeDemoAmount,
} from '../../../utils/kotipotiFormat';
import { parseWalletNumberPool, pickRotatingWalletNumber } from '../../../utils/walletPool';

interface DepositPageProps {
  onBack: () => void;
  onOpenRecords: () => void;
  onOpenWithdraw: () => void;
  onOpenSupport: () => void;
}

const DEPOSIT_PRESETS = [100, 200, 500, 1000, 3000, 5000, 10000, 20000];

const PAYMENT_CHANNELS = [
  { id: 'bdt-1', label: 'BDT', sub: 'দ্রুত লাইন ১' },
  { id: 'bdt-2', label: 'BDT', sub: 'দ্রুত লাইন ২' },
  { id: 'bdt-3', label: 'BDT', sub: 'দ্রুত লাইন ৩' },
  { id: 'bdt-4', label: 'BDT', sub: 'বিকল্প লাইন ৪' },
  { id: 'bdt-5', label: 'BDT', sub: 'বিকল্প লাইন ৫' },
  { id: 'bdt-6', label: 'BDT', sub: 'বিকল্প লাইন ৬' },
];

export function DepositPage({
  onBack,
  onOpenRecords,
}: DepositPageProps) {
  const { profile, appSettings, submitDepositRequest, showToast } = useKotipoti();
  const [step, setStep] = useState<'select' | 'voucher'>('select');
  const [methodId, setMethodId] = useState<'nagad' | 'bkash' | 'rocket' | 'upay'>('nagad');
  const [channelId, setChannelId] = useState<string>('bdt-1');
  const [amountInput, setAmountInput] = useState<string>('');
  const [showBonusDrawer, setShowBonusDrawer] = useState<boolean>(false);
  const [wantsBonus, setWantsBonus] = useState<boolean>(false);
  const [trxId, setTrxId] = useState<string>('');
  const [voucherLang, setVoucherLang] = useState<'bn' | 'en'>('bn');
  const [copied, setCopied] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const orderedMethods = useMemo(() => {
    // Match reference order: Nagad first, then bKash, Rocket, Upay
    const order: ('nagad' | 'bkash' | 'rocket' | 'upay')[] = ['nagad', 'bkash', 'rocket', 'upay'];
    return order
      .map((id) => WALLET_METHODS.find((m) => m.id === id))
      .filter((m): m is (typeof WALLET_METHODS)[number] => Boolean(m));
  }, []);

  const parsedAmount = sanitizeDemoAmount(amountInput);
  const isAmountValid =
    parsedAmount >= appSettings.minDeposit && parsedAmount <= appSettings.maxDeposit;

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
  const getMethodType = (id: 'bkash' | 'nagad' | 'rocket' | 'upay') =>
    id === 'bkash'
      ? appSettings.bkashType
      : id === 'nagad'
        ? appSettings.nagadType
        : id === 'rocket'
          ? appSettings.rocketType
          : appSettings.upayType;

  const getMethodPoolRaw = (id: 'bkash' | 'nagad' | 'rocket' | 'upay') =>
    id === 'bkash'
      ? appSettings.bkashNumbersPool
      : id === 'nagad'
        ? appSettings.nagadNumbersPool
        : id === 'rocket'
          ? appSettings.rocketNumbersPool
          : appSettings.upayNumbersPool;

  const getMethodPrimary = (id: 'bkash' | 'nagad' | 'rocket' | 'upay') =>
    id === 'bkash'
      ? appSettings.bkashNumber
      : id === 'nagad'
        ? appSettings.nagadNumber
        : id === 'rocket'
          ? appSettings.rocketNumber
          : appSettings.upayNumber;

  const activePool = useMemo(
    () => parseWalletNumberPool(getMethodPrimary(methodId), getMethodPoolRaw(methodId)),
    [methodId, appSettings],
  );
  const [rotationNonce, setRotationNonce] = useState(0);
  const pickedSlot = useMemo(
    () => pickRotatingWalletNumber(activePool, getMethodPrimary(methodId)),
    // Re-roll intentionally when method, channel, pool, or rotationNonce changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [activePool, methodId, channelId, rotationNonce],
  );
  const channelNumber = pickedSlot.number;

  const typeInfo = getWalletTypeInfo(methodObj.name, getMethodType(methodId));
  const selectedModeTitle = `${typeInfo.actionEn} ${methodObj.name}`;

  const visiblePresets = DEPOSIT_PRESETS.filter(
    (amt) => amt >= appSettings.minDeposit && amt <= Math.max(appSettings.maxDeposit, 20000),
  );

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

  function handleNext() {
    setErrorMsg(null);
    if (!isAmountValid) {
      setErrorMsg(
        `পরিমাণ ৳ ${appSettings.minDeposit.toLocaleString('en-IN')} থেকে ৳ ${appSettings.maxDeposit.toLocaleString('en-IN')} এর মধ্যে হতে হবে।`,
      );
      return;
    }
    setRotationNonce((n) => n + 1);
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
    const annotatedTrx =
      pickedSlot.totalSlots > 1
        ? `${trxId.trim()} [To:${channelNumber}]`
        : trxId.trim();
    const res = await submitDepositRequest({
      method: methodObj.name,
      amount: parsedAmount,
      trxId: annotatedTrx,
      wantsBonus: canUseBonus && wantsBonus,
    });
    setSubmitting(false);
    if (!res.ok) {
      setErrorMsg(res.message);
      return;
    }
    setTrxId('');
    setAmountInput('');
    setStep('select');
    onOpenRecords();
  }

  /* ───────────── Step 2: Payment Number & TrxID Voucher ───────────── */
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
      <div className="min-h-screen bg-white text-slate-900">
        <header className="sticky top-0 z-30 flex items-center justify-between bg-[#0B663A] px-4 py-3.5 text-white shadow-md">
          <div className="space-y-0.5">
            <p className="font-mono-num text-2xl font-extrabold tracking-tight">
              BDT{' '}
              {parsedAmount.toLocaleString('en-IN', {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}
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
            <button
              type="button"
              onClick={() => setStep('select')}
              className="rounded-full border border-white/35 bg-white/15 px-3 py-1 text-[11px] font-bold text-white"
            >
              {isBn ? 'বাতিল করুন' : 'Cancel'}
            </button>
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
        </header>

        <div className="mx-auto max-w-[460px] space-y-5 px-4 py-5">
          <p className="text-sm font-bold leading-relaxed text-[#E11D48]">
            {isBn
              ? `আপনি যদি টাকার পরিমাণ পরিবর্তন করেন (BDT ${parsedAmount.toLocaleString('en-IN')}), রিকোয়েস্টটি বাতিল হতে পারে।`
              : `If you change the amount (BDT ${parsedAmount.toLocaleString('en-IN')}), your request may be rejected.`}
          </p>

          <div
            className={`flex items-center gap-3.5 rounded-xl px-4 py-3.5 text-white shadow-md ${providerBg}`}
          >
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
                {isBn
                  ? `${typeInfo.labelBn} · অবশ্যই ${typeInfo.actionBn} করবেন`
                  : `${typeInfo.labelEn} · Use ${typeInfo.actionEn}`}
              </p>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <p className="text-base font-extrabold text-slate-900">
                Wallet No<span className="text-[#E11D48]">*</span>
              </p>
              {pickedSlot.totalSlots > 1 && (
                <span className="rounded-full bg-sky-100 px-2.5 py-0.5 text-[10px] font-bold text-sky-800">
                  লাইন #{pickedSlot.slotIndex + 1} / {pickedSlot.totalSlots}
                </span>
              )}
            </div>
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

          <div className="space-y-2">
            <label
              htmlFor="voucher-trx-input"
              className="block text-sm font-extrabold text-slate-900"
            >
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

          <div className="pt-1 text-center">
            <button
              type="button"
              disabled={submitting}
              onClick={() => void handleConfirmVoucher()}
              className="min-h-[48px] w-full rounded-xl bg-gradient-to-r from-[#0B663A] to-[#059669] px-8 py-3 text-sm font-extrabold text-white shadow-md transition-transform active:scale-[0.98] disabled:opacity-50"
            >
              {submitting ? (isBn ? 'জমা হচ্ছে...' : 'Submitting...') : isBn ? 'নিশ্চিত করুন' : 'Confirm'}
            </button>
          </div>

          <div className="space-y-1 border-t border-slate-200 pt-4 text-xs leading-relaxed">
            <p className="font-extrabold text-slate-900">{isBn ? 'সতর্কতাঃ' : 'Notice:'}</p>
            <p className="font-semibold text-[#E11D48]">
              {isBn
                ? `সঠিক পরিমাণ (৳ ${parsedAmount.toLocaleString('en-IN')}) দিয়ে ${typeInfo.actionBn} করে TrxID সাবমিট করুন।`
                : `Use ${typeInfo.actionEn} with the exact amount (BDT ${parsedAmount.toLocaleString('en-IN')}) and submit the TrxID.`}
            </p>
          </div>
        </div>
      </div>
    );
  }

  /* ───────────── Step 1: Light Deposit Screen matching attached reference ───────────── */
  return (
    <div className="min-h-screen bg-white pb-24 text-slate-900">
      {/* Clean Light Top Header */}
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-slate-100 bg-white px-3">
        <button
          type="button"
          onClick={onBack}
          aria-label="পিছনে যান"
          className="flex h-10 w-10 items-center justify-center rounded-full text-slate-400 hover:bg-slate-100 hover:text-slate-700"
        >
          <ChevronLeft className="h-6 w-6" />
        </button>

        <h1 className="text-[17px] font-bold tracking-wide text-[#2580E8]">জমা দিন</h1>

        <button
          type="button"
          onClick={onOpenRecords}
          aria-label="জমা রেকর্ড"
          className="flex h-10 w-10 items-center justify-center rounded-full text-[#2580E8] hover:bg-sky-50"
        >
          <ClipboardCheck className="h-5 w-5" />
        </button>
      </header>

      <div className="mx-auto max-w-[480px] space-y-5 px-3.5 py-4">
        {/* Section 1: আমানতের মোড */}
        <section className="space-y-3">
          <h2 className="flex items-center gap-2 text-[15px] font-bold text-slate-900">
            <span className="h-2 w-2 rounded-full bg-[#F59E0B]" />
            আমানতের মোড
          </h2>

          <div className="grid grid-cols-4 gap-2">
            {orderedMethods.map((m) => {
              const active = methodId === m.id;
              const info = getWalletTypeInfo(m.name, getMethodType(m.id));
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setMethodId(m.id)}
                  className={`relative flex min-h-[106px] flex-col items-center justify-start gap-2 overflow-hidden rounded-lg border px-1.5 pb-2.5 pt-3 text-center transition-all ${
                    active
                      ? 'border-[#E63946] bg-white shadow-[0_0_0_0.5px_#E63946]'
                      : 'border-slate-200 bg-white hover:border-slate-300'
                  }`}
                >
                  <div className="flex h-11 w-11 items-center justify-center overflow-hidden rounded-lg bg-slate-50 p-0.5">
                    {m.badgeImg ? (
                      <img
                        src={m.badgeImg}
                        alt={m.name}
                        className="h-full w-full rounded-md object-contain"
                      />
                    ) : (
                      <span
                        className="flex h-full w-full items-center justify-center rounded-md text-xs font-black text-white"
                        style={{ backgroundColor: m.accent }}
                      >
                        {m.name.slice(0, 2).toUpperCase()}
                      </span>
                    )}
                  </div>

                  <span
                    className={`text-[11px] font-bold leading-tight ${
                      active ? 'text-[#E63946]' : 'text-slate-700'
                    }`}
                  >
                    {info.actionEn}
                    <br />
                    {m.name}
                  </span>

                  {/* Bottom-right red triangle check badge */}
                  {active && (
                    <span
                      aria-hidden="true"
                      className="absolute bottom-0 right-0 h-5 w-5 bg-[#E63946]"
                      style={{ clipPath: 'polygon(100% 0, 0 100%, 100% 100%)' }}
                    >
                      <Check className="absolute bottom-[1px] right-[1px] h-2.5 w-2.5 text-white stroke-[3]" />
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </section>

        {/* Section 2: পেমেন্ট চ্যানেল */}
        <section className="space-y-3">
          <h2 className="flex items-center gap-2 text-[15px] font-bold text-slate-900">
            <span className="h-2 w-2 rounded-full bg-[#2DD4BF]" />
            পেমেন্ট চ্যানেল
          </h2>

          <div className="grid grid-cols-3 gap-2.5">
            {PAYMENT_CHANNELS.map((ch) => {
              const active = channelId === ch.id;
              return (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => setChannelId(ch.id)}
                  title={ch.sub}
                  className={`flex min-h-[54px] items-center justify-center rounded-lg border text-sm font-extrabold tracking-wide transition-all ${
                    active
                      ? 'border-[#E63946] bg-white text-[#E63946]'
                      : 'border-slate-200 bg-white text-slate-800 hover:border-slate-300'
                  }`}
                >
                  {ch.label}
                </button>
              );
            })}
          </div>

          <div className="pt-1">
            <p className="text-[15px] font-medium text-slate-800">{selectedModeTitle}</p>
            <p className="mt-0.5 text-xs font-semibold text-[#E63946]">{typeInfo.instructionBn}</p>
          </div>
        </section>

        {/* Section 3: জমা পরিমাণ */}
        <section className="space-y-3">
          <h2 className="flex items-center gap-2 text-[15px] font-bold text-slate-900">
            <span className="h-2 w-2 rounded-full bg-[#F43F5E]" />
            জমা পরিমাণ
          </h2>

          <div className="grid grid-cols-5 gap-2">
            {visiblePresets.map((amt) => {
              const active = parsedAmount === amt;
              return (
                <button
                  key={amt}
                  type="button"
                  onClick={() => {
                    setAmountInput(String(amt));
                    setErrorMsg(null);
                  }}
                  className={`font-mono-num flex min-h-[42px] items-center justify-center rounded-md border text-[13px] font-semibold transition-all ${
                    active
                      ? 'border-[#E63946] bg-rose-50/70 text-[#E63946]'
                      : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                  }`}
                >
                  {amt.toLocaleString('en-IN')}
                </button>
              );
            })}
          </div>

          <div className="flex min-h-[48px] items-center gap-2.5 rounded-lg border border-slate-200 bg-[#F8FAFC] px-3.5 focus-within:border-[#2580E8] focus-within:bg-white">
            <span className="text-base font-bold text-slate-700">৳</span>
            <input
              type="number"
              inputMode="numeric"
              min={appSettings.minDeposit}
              max={appSettings.maxDeposit}
              value={amountInput}
              onChange={(e) => {
                setAmountInput(e.target.value);
                setErrorMsg(null);
              }}
              placeholder={`${appSettings.minDeposit} - ${appSettings.maxDeposit.toLocaleString('en-IN')}`}
              className="font-mono-num w-full bg-transparent text-[15px] font-semibold text-slate-900 placeholder:text-slate-400 focus:outline-none"
            />
          </div>

          {errorMsg && <p className="text-xs font-bold text-[#E63946]">{errorMsg}</p>}

          {/* Centered Blue Chevron toggle for optional First Deposit Bonus */}
          <div className="flex justify-center pt-1">
            <button
              type="button"
              onClick={() => setShowBonusDrawer((prev) => !prev)}
              aria-label="বোনাস অপশন দেখুন"
              className="flex h-8 w-8 items-center justify-center rounded-full bg-[#2580E8] text-white shadow-sm transition-transform active:scale-95"
            >
              {showBonusDrawer ? (
                <ChevronUp className="h-5 w-5" />
              ) : (
                <ChevronDown className="h-5 w-5" />
              )}
            </button>
          </div>

          {showBonusDrawer && (
            <div className="space-y-3 rounded-xl border border-slate-200 bg-[#F8FAFC] p-3.5">
              {canUseBonus ? (
                <>
                  <div className="flex items-center justify-between gap-2">
                    <p className="flex items-center gap-1.5 text-xs font-extrabold text-slate-900">
                      <Gift className="h-4 w-4 text-[#E63946]" />
                      প্রথম ডিপোজিট {appSettings.firstDepositBonusPercent}% বোনাস
                    </p>
                    <span className="rounded-full bg-emerald-600 px-2 py-0.5 text-[10px] font-bold text-white">
                      ঐচ্ছিক
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setWantsBonus(true)}
                      className={`rounded-lg border p-2.5 text-left transition-all ${
                        wantsBonus
                          ? 'border-[#0B663A] bg-emerald-50'
                          : 'border-slate-200 bg-white'
                      }`}
                    >
                      <p className="text-xs font-extrabold text-[#0B663A]">
                        {appSettings.firstDepositBonusPercent}% বোনাস নিন
                      </p>
                      <p className="mt-0.5 text-[10px] text-slate-600">
                        টার্নওভার: ডিপোজিট 1× + বোনাস {appSettings.turnoverMultiplier}×
                      </p>
                    </button>
                    <button
                      type="button"
                      onClick={() => setWantsBonus(false)}
                      className={`rounded-lg border p-2.5 text-left transition-all ${
                        !wantsBonus
                          ? 'border-[#E63946] bg-rose-50'
                          : 'border-slate-200 bg-white'
                      }`}
                    >
                      <p className="text-xs font-extrabold text-slate-900">বোনাস ছাড়া জমা</p>
                      <p className="mt-0.5 text-[10px] text-slate-600">টার্নওভার: 1×</p>
                    </button>
                  </div>

                  {wantsBonus && bonusCalc.bonusAmount > 0 && (
                    <div className="rounded-lg border border-emerald-200 bg-white p-2.5 text-xs">
                      <div className="flex justify-between">
                        <span className="text-slate-600">বোনাসসহ মোট পাবেন:</span>
                        <span className="font-mono-num font-extrabold text-[#0B663A]">
                          ৳ {bonusCalc.totalCredit.toLocaleString('en-IN')}
                        </span>
                      </div>
                    </div>
                  )}
                </>
              ) : (
                <div className="flex items-center justify-between text-xs text-slate-700">
                  <span>নির্বাচিত নম্বর ({methodObj.name}):</span>
                  <span className="font-mono-num font-bold text-slate-900">{channelNumber}</span>
                </div>
              )}
            </div>
          )}
        </section>
      </div>

      {/* Full-Width Sticky Bottom "পরবর্তী" Button matching Screenshot */}
      <div className="fixed bottom-0 left-1/2 z-30 w-full max-w-[480px] -translate-x-1/2">
        <button
          type="button"
          onClick={handleNext}
          className={`min-h-[54px] w-full text-[16px] font-bold tracking-wide transition-colors ${
            isAmountValid
              ? 'bg-gradient-to-r from-[#2580E8] to-[#1D6FD1] text-white active:opacity-90'
              : 'bg-[#C4C4C4] text-white'
          }`}
        >
          পরবর্তী
        </button>
      </div>
    </div>
  );
}
