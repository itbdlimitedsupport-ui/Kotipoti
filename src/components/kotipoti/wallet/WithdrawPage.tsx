import { useMemo, useState } from 'react';
import {
  ChevronLeft,
  ClipboardList,
  Eye,
  EyeOff,
  Lock,
  MessageCircle,
  Plus,
  RefreshCw,
  Trash2,
  Wallet,
  X,
} from 'lucide-react';
import { useKotipoti } from '../../../context/KotipotiContext';
import { WALLET_METHODS } from '../../../data/kotipotiData';
import { formatBdt, getTurnoverStatus, sanitizeDemoAmount } from '../../../utils/kotipotiFormat';
import {
  formatWalletTimestamp,
  maskWalletNumber,
  MAX_BOUND_WALLETS,
  parseBoundWallets,
} from '../../../utils/referralAndWallet';

interface WithdrawPageProps {
  onBack: () => void;
  onOpenRecords: () => void;
  onOpenDeposit: () => void;
  onOpenSecurity: () => void;
  onOpenSupport: () => void;
}

const DAILY_LIMIT = 99;

export function WithdrawPage({
  onBack,
  onOpenRecords,
  onOpenSupport,
}: WithdrawPageProps) {
  const {
    profile,
    appSettings,
    walletRequests,
    refreshBalance,
    submitWithdrawRequest,
    addBoundWallet,
    removeBoundWallet,
    setTransactionPin,
    verifyTransactionPin,
  } = useKotipoti();

  const boundWallets = useMemo(
    () =>
      profile?.boundWallets ??
      parseBoundWallets(undefined, profile?.boundWalletMethod, profile?.boundWalletNumber),
    [profile?.boundWallets, profile?.boundWalletMethod, profile?.boundWalletNumber],
  );

  const [selectedIdx, setSelectedIdx] = useState(0);
  const safeIdx = boundWallets.length > 0 ? Math.min(selectedIdx, boundWallets.length - 1) : 0;
  const activeWallet = boundWallets[safeIdx];

  const [amountInput, setAmountInput] = useState('');
  const [txPinInput, setTxPinInput] = useState('');
  const [showPin, setShowPin] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Add E-wallet modal state
  const [bindOpen, setBindOpen] = useState(false);
  const [newMethod, setNewMethod] = useState<string>('bKash');
  const [newNumber, setNewNumber] = useState('');
  const [bindError, setBindError] = useState<string | null>(null);

  // Inline Set TX PIN modal if user hasn't configured one yet
  const [pinSetupOpen, setPinSetupOpen] = useState(false);
  const [newPin, setNewPin] = useState('');
  const [pinSetupErr, setPinSetupErr] = useState<string | null>(null);

  const balance = profile?.demoBalance ?? 0;
  const parsedAmount = sanitizeDemoAmount(amountInput);
  const turnover = getTurnoverStatus(
    profile?.turnoverRequired ?? 0,
    profile?.turnoverCompleted ?? 0,
  );

  const todayWithdrawCount = useMemo(() => {
    const todayStr = new Date().toISOString().slice(0, 10);
    return walletRequests.filter(
      (r) => r.requestType === 'withdraw' && r.createdAtIso.slice(0, 10) === todayStr,
    ).length;
  }, [walletRequests]);
  const remainingToday = Math.max(0, DAILY_LIMIT - todayWithdrawCount);

  async function handleRefresh() {
    setRefreshing(true);
    await refreshBalance();
    window.setTimeout(() => setRefreshing(false), 450);
  }

  async function handleBindWallet() {
    setBindError(null);
    const res = await addBoundWallet(newMethod, newNumber);
    if (!res.ok) {
      setBindError(res.message);
      return;
    }
    setNewNumber('');
    setSelectedIdx(0);
    setBindOpen(false);
  }

  async function handleSaveNewPin() {
    setPinSetupErr(null);
    const res = await setTransactionPin(newPin);
    if (!res.ok) {
      setPinSetupErr(res.message);
      return;
    }
    setTxPinInput(newPin.trim());
    setNewPin('');
    setPinSetupOpen(false);
  }

  async function handleSubmit() {
    setErrorMsg(null);
    if (!activeWallet) {
      setErrorMsg('প্রথমে একটি E-wallet নম্বর যুক্ত (+) করুন।');
      return;
    }
    if (!turnover.canWithdraw) {
      setErrorMsg(`উত্তোলনের আগে আরও ৳ ${turnover.remaining.toLocaleString('en-IN')} টার্নওভার সম্পন্ন করুন।`);
      return;
    }
    if (parsedAmount < appSettings.minWithdraw) {
      setErrorMsg(`সর্বনিম্ন উত্তোলন পরিমাণ ৳ ${appSettings.minWithdraw}`);
      return;
    }
    if (parsedAmount > 50000) {
      setErrorMsg('একবারে সর্বোচ্চ উত্তোলন পরিমাণ ৳ 50,000');
      return;
    }
    if (parsedAmount > balance) {
      setErrorMsg('পর্যাপ্ত ব্যালেন্স নেই!');
      return;
    }
    if (profile?.txPinHash) {
      if (!txPinInput.trim()) {
        setErrorMsg('লেনদেন পাসওয়ার্ড দিন।');
        return;
      }
      const validPin = await verifyTransactionPin(txPinInput.trim());
      if (!validPin) {
        setErrorMsg('ভুল লেনদেন পাসওয়ার্ড! আবার চেষ্টা করুন।');
        return;
      }
    } else if (txPinInput.trim().length >= 4 && /^\d{4,6}$/.test(txPinInput.trim())) {
      await setTransactionPin(txPinInput.trim());
    } else {
      setErrorMsg('উত্তোলনের জন্য ৪–৬ সংখ্যার লেনদেন পাসওয়ার্ড দিন।');
      return;
    }

    setSubmitting(true);
    const res = await submitWithdrawRequest({
      method: activeWallet.method,
      amount: parsedAmount,
      accountNumber: activeWallet.number,
    });
    setSubmitting(false);
    if (!res.ok) {
      setErrorMsg(res.message);
      return;
    }
    setAmountInput('');
    setTxPinInput('');
    onOpenRecords();
  }

  const canSubmit =
    Boolean(activeWallet) &&
    turnover.canWithdraw &&
    parsedAmount >= appSettings.minWithdraw &&
    parsedAmount <= balance &&
    txPinInput.trim().length >= 4 &&
    !submitting;

  return (
    <div className="min-h-screen bg-[#FFFFFF] pb-24 text-slate-900">
      {/* Red Header matching reference screenshot */}
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between bg-[#C81E1E] px-3 text-white shadow">
        <button
          type="button"
          onClick={onBack}
          aria-label="পিছনে যান"
          className="flex h-9 w-9 items-center justify-center rounded-full active:bg-white/15"
        >
          <ChevronLeft className="h-6 w-6 text-[#FDE047]" />
        </button>

        <h1 className="text-base font-extrabold tracking-wide">উত্তোলন</h1>

        <button
          type="button"
          onClick={onOpenRecords}
          aria-label="উত্তোলন রেকর্ড"
          className="flex h-9 w-9 items-center justify-center rounded-full active:bg-white/15"
        >
          <ClipboardList className="h-5 w-5 text-white" />
        </button>
      </header>

      <div className="mx-auto max-w-[480px] space-y-4 px-4 pt-3.5">
        {/* Bound E-wallet Carousel Section */}
        <section className="relative">
          <div className="mb-2.5 flex items-center justify-between">
            <h2 className="text-sm font-extrabold text-slate-700">
              আবদ্ধ E wallet ({boundWallets.length}/{MAX_BOUND_WALLETS})
            </h2>
            {boundWallets.length > 0 && activeWallet && (
              <button
                type="button"
                onClick={() => void removeBoundWallet(activeWallet.id)}
                className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold text-rose-600 hover:bg-rose-50"
              >
                <Trash2 className="h-3 w-3" /> মুছুন
              </button>
            )}
          </div>

          {boundWallets.length === 0 ? (
            <button
              type="button"
              onClick={() => setBindOpen(true)}
              className="flex h-[132px] w-full flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50 text-slate-600 transition-colors hover:border-[#C81E1E]"
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-rose-100 text-[#C81E1E]">
                <Plus className="h-6 w-6" />
              </span>
              <span className="text-xs font-extrabold">প্রথম E-wallet (bKash / Nagad) যুক্ত করুন</span>
            </button>
          ) : (
            <>
              <div className="no-scrollbar flex snap-x snap-mandatory gap-3 overflow-x-auto p-1">
                {boundWallets.map((w, idx) => {
                  const selected = idx === safeIdx;
                  return (
                    <button
                      key={w.id}
                      type="button"
                      onClick={() => {
                        setSelectedIdx(idx);
                        setErrorMsg(null);
                      }}
                      className={`relative h-[136px] w-[88%] shrink-0 snap-center overflow-hidden rounded-2xl p-4 text-left text-white shadow-md transition-all ${
                        selected ? 'ring-2 ring-[#2563EB]' : 'opacity-80'
                      }`}
                      style={{
                        background:
                          'linear-gradient(125deg, #7C6DF8 0%, #689DF6 48%, #2FE2C8 100%)',
                      }}
                    >
                      {/* Decorative curved wave lines matching screenshot */}
                      <svg
                        viewBox="0 0 320 140"
                        className="pointer-events-none absolute inset-0 h-full w-full opacity-20"
                        preserveAspectRatio="none"
                        aria-hidden="true"
                      >
                        {Array.from({ length: 10 }, (_, i) => (
                          <path
                            key={i}
                            d={`M ${-20 + i * 28} 150 Q ${60 + i * 24} 30 ${160 + i * 28} -10`}
                            fill="none"
                            stroke="#FFFFFF"
                            strokeWidth="1.6"
                          />
                        ))}
                      </svg>

                      <div className="relative flex h-full flex-col justify-between">
                        <div className="flex items-center gap-2">
                          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-white text-[#6D5DF6] shadow-sm">
                            <Wallet className="h-4 w-4" />
                          </span>
                          <span className="text-base font-black tracking-wide">{w.method}</span>
                        </div>

                        <p className="font-mono-num text-xl font-black tracking-[0.08em] text-white drop-shadow-sm">
                          {maskWalletNumber(w.number)}
                        </p>

                        <p className="font-mono-num text-[11px] font-semibold text-white/90">
                          {formatWalletTimestamp(w.addedAtIso)}
                        </p>
                      </div>

                      {/* Subtle big E watermark */}
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute -bottom-5 right-3 select-none text-[110px] font-black leading-none text-white/15"
                      >
                        E
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Dots pagination */}
              <div className="mt-2.5 flex items-center justify-center gap-1.5">
                {boundWallets.map((w, idx) => (
                  <button
                    key={w.id}
                    type="button"
                    aria-label={`ওয়ালেট ${idx + 1}`}
                    onClick={() => setSelectedIdx(idx)}
                    className={`h-2 rounded-full transition-all ${
                      idx === safeIdx ? 'w-2.5 bg-[#2563EB]' : 'w-2 bg-slate-300'
                    }`}
                  />
                ))}
              </div>
            </>
          )}

          {/* Floating Red '+' Button matching screenshot */}
          {boundWallets.length < MAX_BOUND_WALLETS && (
            <button
              type="button"
              onClick={() => setBindOpen(true)}
              aria-label="নতুন E-wallet যুক্ত করুন"
              className="absolute -bottom-5 right-0 z-10 flex h-11 w-11 items-center justify-center rounded-full bg-[#FF0F19] text-white shadow-[0_6px_18px_rgba(255,15,25,0.45)] transition-transform active:scale-95"
            >
              <Plus className="h-6 w-6" />
            </button>
          )}
        </section>

        {/* Info & Balance Block */}
        <section className="space-y-2 border-t border-slate-100 pt-5 text-xs">
          <div className="flex items-center gap-6 text-slate-500">
            <span>উত্তোলন সময়:</span>
            <span className="font-bold text-slate-600">24 ঘন্টা</span>
          </div>
          <p className="text-slate-500">
            দৈনিক উত্তোলন <strong className="text-slate-700">{DAILY_LIMIT} (বার)</strong>, অবশিষ্ট উত্তোলন{' '}
            <strong className="text-slate-700">{remainingToday} (বার)</strong>
          </p>
          <p className="font-bold text-slate-900">
            প্রধান ওয়ালেট: <span className="font-mono-num">{formatBdt(balance)}</span>
          </p>
          <p className="font-bold text-slate-900">
            উপলব্ধ পরিমাণ: <span className="font-mono-num">{formatBdt(turnover.canWithdraw ? balance : 0)}</span>
          </p>

          {turnover.required > 0 && !turnover.canWithdraw && (
            <div className="mt-2 flex items-center gap-2 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-[11px] font-bold text-amber-800">
              <Lock className="h-4 w-4 shrink-0" />
              <span>টার্নওভার বাকি: {formatBdt(turnover.remaining)} ({turnover.progressPct}%)</span>
            </div>
          )}

          {/* Light-blue pill refresh button matching screenshot */}
          <div className="flex justify-center pt-2">
            <button
              type="button"
              onClick={() => void handleRefresh()}
              className="inline-flex min-h-[38px] items-center justify-center gap-2 rounded-full bg-[#DCEBFF] px-5 text-xs font-extrabold text-[#2563EB] transition-colors hover:bg-[#CBE2FF]"
            >
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#2563EB] text-white">
                <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
              </span>
              আপনার ব্যালেন্স রিফ্রেশ করুন
            </button>
          </div>
        </section>

        {/* Withdraw Form Inputs */}
        <section className="space-y-3 pt-1">
          <p className="text-xs font-extrabold text-slate-800">উত্তোলন পরিমাণ:</p>

          {/* Amount Input Row */}
          <div className="flex items-center gap-3 rounded-xl border border-slate-300 bg-white px-4 py-3 focus-within:border-[#2563EB]">
            <label htmlFor="wd-amount" className="w-24 shrink-0 text-sm font-bold text-slate-800">
              পরিমাণ
            </label>
            <input
              id="wd-amount"
              type="number"
              inputMode="decimal"
              value={amountInput}
              onChange={(e) => {
                setAmountInput(e.target.value);
                setErrorMsg(null);
              }}
              placeholder={`${appSettings.minWithdraw} ~ 50,000`}
              className="font-mono-num w-full bg-transparent text-sm font-bold text-slate-900 placeholder:text-slate-400 focus:outline-none"
            />
          </div>

          {/* Transaction Password Input Row */}
          <div className="flex items-center gap-3 rounded-xl border border-slate-300 bg-white px-4 py-3 focus-within:border-[#2563EB]">
            <label htmlFor="wd-pin" className="shrink-0 whitespace-nowrap text-sm font-bold text-slate-800">
              লেনদেন পাসওয়ার্ড
            </label>
            <input
              id="wd-pin"
              type={showPin ? 'text' : 'password'}
              inputMode="numeric"
              maxLength={6}
              value={txPinInput}
              onChange={(e) => {
                setTxPinInput(e.target.value);
                setErrorMsg(null);
              }}
              placeholder={profile?.hasTxPin ? 'লেনদেন পাসওয়ার্ড' : 'নতুন ৪–৬ সংখ্যার পিন'}
              className="font-mono-num w-full bg-transparent text-sm font-bold text-slate-900 placeholder:text-slate-400 focus:outline-none"
            />
            <button
              type="button"
              onClick={() => setShowPin((p) => !p)}
              aria-label="পাসওয়ার্ড দেখুন"
              className="text-slate-500"
            >
              {showPin ? <Eye className="h-5 w-5" /> : <EyeOff className="h-5 w-5" />}
            </button>
          </div>

          {!profile?.hasTxPin && (
            <button
              type="button"
              onClick={() => setPinSetupOpen(true)}
              className="text-[11px] font-bold text-[#2563EB] hover:underline"
            >
              আগে থেকেই লেনদেন পাসওয়ার্ড সেট করতে চান? এখানে ট্যাপ করুন
            </button>
          )}

          {errorMsg && <p className="text-xs font-bold text-rose-600">{errorMsg}</p>}

          <button
            type="button"
            disabled={!canSubmit}
            onClick={() => void handleSubmit()}
            className={`min-h-[48px] w-full rounded-xl text-sm font-extrabold transition-all ${
              canSubmit
                ? 'bg-[#C81E1E] text-white shadow-md active:scale-[0.99]'
                : 'bg-[#E2E8F0] text-slate-400'
            }`}
          >
            {submitting ? 'জমা হচ্ছে...' : 'জমা দিন'}
          </button>

          <p className="pt-1 text-center text-[10.5px] leading-relaxed text-slate-400">
            ভার্চুয়াল পয়েন্টস উত্তোলন রিকোয়েস্ট — অ্যাডমিন অনুমোদনের পর আপনার ভার্চুয়াল ব্যালেন্স আপডেট হবে।
          </p>
        </section>
      </div>

      {/* Add New E-Wallet Modal */}
      {bindOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4"
          onClick={() => setBindOpen(false)}
        >
          <div
            className="w-full max-w-[360px] rounded-2xl bg-white p-5 text-slate-900 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-base font-black text-slate-900">নতুন E-wallet যুক্ত করুন</h3>
              <button
                type="button"
                onClick={() => setBindOpen(false)}
                className="rounded-full p-1 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="grid grid-cols-4 gap-1.5 pb-3">
              {WALLET_METHODS.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setNewMethod(m.name)}
                  className={`rounded-xl border py-2 text-xs font-extrabold transition-colors ${
                    newMethod === m.name
                      ? 'border-[#C81E1E] bg-[#C81E1E] text-white'
                      : 'border-slate-200 bg-slate-50 text-slate-700'
                  }`}
                >
                  {m.shortLabel}
                </button>
              ))}
            </div>

            <input
              type="tel"
              value={newNumber}
              onChange={(e) => {
                setNewNumber(e.target.value);
                setBindError(null);
              }}
              placeholder="01XXXXXXXXX"
              className="font-mono-num w-full rounded-xl border border-slate-300 px-3.5 py-3 text-sm font-bold text-slate-900 focus:border-[#2563EB] focus:outline-none"
            />
            {bindError && <p className="mt-2 text-xs font-bold text-rose-600">{bindError}</p>}

            <button
              type="button"
              onClick={() => void handleBindWallet()}
              className="mt-4 min-h-[44px] w-full rounded-xl bg-[#C81E1E] text-sm font-extrabold text-white shadow"
            >
              যুক্ত করুন
            </button>
          </div>
        </div>
      )}

      {/* Set TX PIN Modal */}
      {pinSetupOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4"
          onClick={() => setPinSetupOpen(false)}
        >
          <div
            className="w-full max-w-[340px] rounded-2xl bg-white p-5 text-slate-900 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-base font-black text-slate-900">লেনদেন পাসওয়ার্ড সেট করুন</h3>
              <button
                type="button"
                onClick={() => setPinSetupOpen(false)}
                className="rounded-full p-1 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <input
              type="password"
              inputMode="numeric"
              maxLength={6}
              value={newPin}
              onChange={(e) => {
                setNewPin(e.target.value.replace(/\D/g, ''));
                setPinSetupErr(null);
              }}
              placeholder="৪–৬ সংখ্যার পিন"
              className="font-mono-num w-full rounded-xl border border-slate-300 px-3.5 py-3 text-sm font-bold text-slate-900 focus:border-[#2563EB] focus:outline-none"
            />
            {pinSetupErr && <p className="mt-2 text-xs font-bold text-rose-600">{pinSetupErr}</p>}
            <button
              type="button"
              onClick={() => void handleSaveNewPin()}
              className="mt-4 min-h-[42px] w-full rounded-xl bg-[#2563EB] text-sm font-extrabold text-white"
            >
              পিন সংরক্ষণ করুন
            </button>
          </div>
        </div>
      )}

      {/* Floating Blue Live Chat FAB */}
      <button
        type="button"
        onClick={onOpenSupport}
        aria-label="Live Chat Support"
        className="fixed bottom-5 right-4 z-30 flex h-13 w-13 items-center justify-center rounded-full border-2 border-white bg-[#2563EB] text-white shadow-[0_8px_22px_rgba(37,99,235,0.45)] transition-transform active:scale-95"
      >
        <MessageCircle className="h-6 w-6" />
      </button>
    </div>
  );
}
