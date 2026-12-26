import { useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Copy,
  CreditCard,
  Crown,
  Download,
  FileText,
  Gift,
  Headphones,
  HelpCircle,
  History,
  KeyRound,
  Lock,
  LogOut,
  Mail,
  MessageSquare,
  Pencil,
  RefreshCw,
  Shield,
  ShieldCheck,
  Swords,
  TrendingUp,
  User,
  UserPlus,
  Wallet,
  Zap,
} from 'lucide-react';
import { useKotipoti } from '../../context/KotipotiContext';
import { KOTIPOTI_ASSETS, WALLET_METHODS } from '../../data/kotipotiData';
import { computeVipProgress, formatBdt, getTurnoverStatus } from '../../utils/kotipotiFormat';
import { computeSecurityCenterScore } from '../../utils/winnerFormat';

interface KotipotiProfileViewProps {
  initialSection?: 'center' | 'security';
  onOpenWallet: (tab?: 'deposit' | 'withdraw' | 'records') => void;
  onNavigateRewards: () => void;
  onOpenVip?: () => void;
  onOpenMyRewards?: () => void;
  onOpenGiftCode?: () => void;
  onOpenFreeFire?: () => void;
  onOpenSupport: () => void;
  onOpenFeedback?: () => void;
  onOpenFaq: () => void;
  onOpenDownload: () => void;
}

export function KotipotiProfileView({
  initialSection = 'center',
  onOpenWallet,
  onNavigateRewards,
  onOpenVip,
  onOpenMyRewards,
  onOpenGiftCode,
  onOpenFreeFire,
  onOpenSupport,
  onOpenFeedback,
  onOpenFaq,
  onOpenDownload,
}: KotipotiProfileViewProps) {
  const {
    profile,
    isAdmin,
    setAdminModalOpen,
    playHistory,
    walletRequests,
    transactions,
    cloudStatus,
    signInWithGoogle,
    updateDisplayName,
    updateBoundWallet,
    updateSecurityMeta,
    refreshBalance,
    logout,
    showToast,
  } = useKotipoti();

  const [section, setSection] = useState<'center' | 'security' | 'history' | 'pnl'>(initialSection);
  const [editRow, setEditRow] = useState<'none' | 'personal' | 'crypto' | 'ewallet' | 'password' | 'txpin'>('none');
  const [editName, setEditName] = useState(profile?.displayName ?? '');
  const [cryptoInput, setCryptoInput] = useState(profile?.cryptoWallet ?? '');
  const [bindMethod, setBindMethod] = useState(profile?.boundWalletMethod || 'bKash');
  const [bindNumber, setBindNumber] = useState(profile?.boundWalletNumber || '');
  const [txPinInput, setTxPinInput] = useState('');

  const secScore = computeSecurityCenterScore({
    hasDisplayName: Boolean(profile?.displayName),
    hasPhoneOrEmail: Boolean(profile?.phone || profile?.email),
    hasCryptoWallet: Boolean(profile?.cryptoWallet),
    hasEWallet: Boolean(profile?.boundWalletNumber),
    hasPasswordAuth: profile?.authSource === 'firebase-google' || profile?.authSource === 'firebase-phone',
    hasTxPin: Boolean(profile?.hasTxPin),
  });

  async function handleCopyUid() {
    if (!profile) return;
    try {
      await navigator.clipboard.writeText(profile.uid);
      showToast('ইউজার আইডি কপি হয়েছে!');
    } catch {
      showToast(profile.uid);
    }
  }

  if (section === 'security') {
    const ringRadius = 38;
    const circumference = 2 * Math.PI * ringRadius;
    const dashOffset = circumference - (secScore.pct / 100) * circumference;

    const secRows: {
      id: 'personal' | 'crypto' | 'ewallet' | 'password' | 'txpin' | 'logout';
      label: string;
      icon: typeof User;
      done: boolean;
    }[] = [
      { id: 'personal', label: 'ব্যক্তিগত তথ্য', icon: User, done: Boolean(profile?.displayName && (profile?.phone || profile?.email)) },
      { id: 'crypto', label: 'ক্রিপ্টো ওয়ালেট সংযোজন করুন', icon: CreditCard, done: Boolean(profile?.cryptoWallet) },
      { id: 'ewallet', label: 'ই-ওয়ালেট বাঁধুন', icon: Wallet, done: Boolean(profile?.boundWalletNumber) },
      { id: 'password', label: 'লগইন পাসওয়ার্ড পরিবর্তন করুন', icon: Lock, done: profile?.authSource === 'firebase-google' || profile?.authSource === 'firebase-phone' },
      { id: 'txpin', label: 'লেনদেন পাসওয়ার্ড', icon: KeyRound, done: Boolean(profile?.hasTxPin) },
      { id: 'logout', label: 'লগআউট', icon: LogOut, done: true },
    ];

    return (
      <div className="-mx-3 -mt-3 -mb-6 min-h-dvh bg-[#F3F4F6] px-3 pb-10 text-slate-900">
        {/* Red Header */}
        <header className="sticky top-0 z-20 -mx-3 mb-3 flex items-center justify-between bg-[#C81E1E] px-3 py-3 text-white shadow">
          <button
            type="button"
            onClick={() => setSection('center')}
            className="flex h-8 w-8 items-center justify-center rounded-lg active:bg-white/15"
            aria-label="Back"
          >
            <ChevronLeft className="h-6 w-6 text-[#FDE047]" />
          </button>
          <h1 className="text-base font-extrabold">সুরক্ষা কেন্দ্র</h1>
          <div className="w-8" />
        </header>

        <div className="space-y-3">
          {/* Summary Card with Circular Gradient Ring */}
          <div className="rounded-2xl bg-white p-4 shadow-sm border border-slate-200/80">
            <div className="flex items-center gap-4">
              <div className="relative h-24 w-24 shrink-0">
                <svg viewBox="0 0 96 96" className="h-full w-full -rotate-90">
                  <defs>
                    <linearGradient id="secRingGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="#06B6D4" />
                      <stop offset="100%" stopColor="#7C3AED" />
                    </linearGradient>
                  </defs>
                  <circle cx="48" cy="48" r={ringRadius} stroke="#E5E7EB" strokeWidth="8" fill="none" />
                  <circle
                    cx="48"
                    cy="48"
                    r={ringRadius}
                    stroke="url(#secRingGrad)"
                    strokeWidth="8"
                    strokeLinecap="round"
                    fill="none"
                    strokeDasharray={circumference}
                    strokeDashoffset={dashOffset}
                  />
                </svg>
                <span className="absolute inset-0 flex items-center justify-center font-mono-num text-xl font-black text-slate-900">
                  {secScore.pct}%
                </span>
              </div>

              <div className="min-w-0 space-y-1">
                <div className="flex items-center gap-1.5 text-sm font-extrabold text-slate-800">
                  <span>নিরাপত্তা শতাংশ:</span>
                  <span className={secScore.pct >= 85 ? 'text-emerald-600' : secScore.pct >= 55 ? 'text-amber-600' : 'text-rose-600'}>
                    {secScore.levelBn}
                  </span>
                </div>
                <div className="flex items-center gap-0.5">
                  {[1, 2, 3, 4, 5].map((i) => (
                    <Zap
                      key={i}
                      className={`h-4 w-4 ${i <= secScore.bolts ? 'fill-amber-400 text-amber-500' : 'text-slate-300'}`}
                    />
                  ))}
                </div>
                <p className="text-[11px] text-slate-500">
                  যোগদান: {new Date(profile?.joinedAtIso ?? Date.now()).toLocaleString()}
                </p>
                <p className="text-[11px] font-semibold text-slate-600">
                  স্ট্যাটাস: {cloudStatus === 'connected' ? 'Firebase Cloud Synced' : 'Local Session'}
                </p>
              </div>
            </div>

            {secScore.pct < 100 && (
              <div className="mt-3 rounded-xl bg-rose-50 px-3 py-2 text-center text-[11px] font-bold text-[#C81E1E] border border-rose-200/70">
                আপনার অ্যাকাউন্ট আরও সুরক্ষিত করতে অসম্পূর্ণ তথ্যগুলো যুক্ত করুন।
              </div>
            )}
          </div>

          {/* Stacked White Setting Rows */}
          <div className="divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
            {secRows.map((row) => {
              const Icon = row.icon;
              const isOpen = editRow === row.id;
              return (
                <div key={row.id}>
                  <button
                    type="button"
                    onClick={() => {
                      if (row.id === 'logout') {
                        void logout();
                        return;
                      }
                      setEditRow(isOpen ? 'none' : row.id);
                    }}
                    className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left active:bg-slate-50"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-500/15 to-purple-500/15 text-purple-700">
                        <Icon className="h-5 w-5" />
                      </span>
                      <span className="truncate text-sm font-bold text-slate-800">{row.label}</span>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      {row.id !== 'logout' && (
                        row.done ? (
                          <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                        ) : (
                          <AlertCircle className="h-4 w-4 text-[#DC2626]" />
                        )
                      )}
                      {row.id !== 'logout' && <Pencil className="h-3.5 w-3.5 text-slate-400" />}
                      <ChevronRight className="h-4 w-4 text-slate-400" />
                    </div>
                  </button>

                  {/* Inline Editors */}
                  {isOpen && row.id === 'personal' && (
                    <div className="flex gap-2 border-t border-slate-100 bg-slate-50 p-3">
                      <input
                        type="text"
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        placeholder="আপনার নাম"
                        className="flex-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 outline-none focus:border-purple-500"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          void updateDisplayName(editName);
                          setEditRow('none');
                        }}
                        className="rounded-xl bg-[#C81E1E] px-4 py-2 text-xs font-bold text-white"
                      >
                        সেভ
                      </button>
                    </div>
                  )}

                  {isOpen && row.id === 'crypto' && (
                    <div className="flex gap-2 border-t border-slate-100 bg-slate-50 p-3">
                      <input
                        type="text"
                        value={cryptoInput}
                        onChange={(e) => setCryptoInput(e.target.value)}
                        placeholder="USDT (TRC20) অ্যাড্রেস"
                        className="flex-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 outline-none focus:border-purple-500"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          if (!cryptoInput.trim()) return;
                          void updateSecurityMeta({ cryptoWallet: cryptoInput.trim() });
                          setEditRow('none');
                        }}
                        className="rounded-xl bg-[#C81E1E] px-4 py-2 text-xs font-bold text-white"
                      >
                        যুক্ত করুন
                      </button>
                    </div>
                  )}

                  {isOpen && row.id === 'ewallet' && (
                    <div className="space-y-2 border-t border-slate-100 bg-slate-50 p-3">
                      <div className="grid grid-cols-4 gap-1.5">
                        {WALLET_METHODS.map((m) => (
                          <button
                            key={m.id}
                            type="button"
                            onClick={() => setBindMethod(m.name)}
                            className={`rounded-lg border py-1.5 text-[11px] font-bold ${
                              bindMethod === m.name
                                ? 'border-[#C81E1E] bg-[#C81E1E] text-white'
                                : 'border-slate-300 bg-white text-slate-700'
                            }`}
                          >
                            {m.shortLabel}
                          </button>
                        ))}
                      </div>
                      <div className="flex gap-2">
                        <input
                          type="tel"
                          value={bindNumber}
                          onChange={(e) => setBindNumber(e.target.value)}
                          placeholder="01XXXXXXXXX"
                          className="flex-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 outline-none focus:border-purple-500"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            void updateBoundWallet(bindMethod, bindNumber);
                            setEditRow('none');
                          }}
                          className="rounded-xl bg-[#C81E1E] px-4 py-2 text-xs font-bold text-white"
                        >
                          যুক্ত করুন
                        </button>
                      </div>
                    </div>
                  )}

                  {isOpen && row.id === 'password' && (
                    <div className="border-t border-slate-100 bg-slate-50 p-3 text-xs text-slate-600">
                      নিরাপত্তার জন্য আমরা কোনো পাসওয়ার্ড ডেটাবেসে সংরক্ষণ করি না। Google বা Firebase Auth-এর মাধ্যমে আপনার অ্যাকাউন্ট সুরক্ষিত রয়েছে।
                    </div>
                  )}

                  {isOpen && row.id === 'txpin' && (
                    <div className="flex gap-2 border-t border-slate-100 bg-slate-50 p-3">
                      <input
                        type="password"
                        maxLength={6}
                        value={txPinInput}
                        onChange={(e) => setTxPinInput(e.target.value.replace(/\D/g, ''))}
                        placeholder="৪–৬ সংখ্যার পিন"
                        className="flex-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 outline-none focus:border-purple-500"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          if (txPinInput.length < 4) {
                            showToast('কমপক্ষে ৪ সংখ্যার পিন দিন।');
                            return;
                          }
                          void updateSecurityMeta({ hasTxPin: true });
                          setTxPinInput('');
                          setEditRow('none');
                        }}
                        className="rounded-xl bg-[#C81E1E] px-4 py-2 text-xs font-bold text-white"
                      >
                        সেট করুন
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  if (section === 'history') {
    return (
      <div className="space-y-4 pb-6">
        <div className="kotipoti-glass flex items-center gap-3 rounded-2xl p-3">
          <button
            type="button"
            onClick={() => setSection('center')}
            className="inline-flex h-9 items-center gap-1 rounded-xl border border-white/15 bg-white/5 px-3 text-xs font-semibold text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> ফিরে যান
          </button>
          <h1 className="kotipoti-gold-text text-base font-bold">খেলার ইতিহাস ({playHistory.length})</h1>
        </div>

        <div className="kotipoti-glass divide-y divide-white/10 rounded-2xl p-4">
          {playHistory.length === 0 ? (
            <p className="py-8 text-center text-xs text-slate-400">এখনো কোনো গেম খেলা হয়নি।</p>
          ) : (
            playHistory.map((p) => (
              <div key={p.id} className="flex items-center justify-between gap-2 py-3 text-xs">
                <div className="min-w-0">
                  <p className="truncate font-bold text-white">{p.gameTitle} · {p.selection}</p>
                  <p className="truncate text-[10px] text-slate-400">{p.outcome}</p>
                </div>
                <div className="text-right shrink-0">
                  <p
                    className={`font-mono-num font-bold ${
                      p.status === 'won' || p.payout > 0
                        ? 'text-emerald-300'
                        : p.status === 'pending'
                          ? 'text-amber-300'
                          : 'text-rose-300'
                    }`}
                  >
                    {p.status === 'won' || p.payout > 0
                      ? `+${formatBdt(p.payout, false)}`
                      : p.status === 'pending'
                        ? 'অপেক্ষমাণ'
                        : `-${formatBdt(p.stake, false)}`}
                  </p>
                  <p className="text-[9px] uppercase text-slate-400">
                    {p.status === 'won' ? 'জয়ী' : p.status === 'pending' ? 'অপেক্ষমাণ' : 'পরাজিত'}
                  </p>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    );
  }

  if (section === 'pnl') {
    const net = (profile?.totalWon ?? 0) - (profile?.totalWagered ?? 0);
    return (
      <div className="space-y-4 pb-6">
        <div className="kotipoti-glass flex items-center gap-3 rounded-2xl p-3">
          <button
            type="button"
            onClick={() => setSection('center')}
            className="inline-flex h-9 items-center gap-1 rounded-xl border border-white/15 bg-white/5 px-3 text-xs font-semibold text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> ফিরে যান
          </button>
          <h1 className="kotipoti-gold-text text-base font-bold">লাভ ও লস হিসাব</h1>
        </div>
        <div className="grid grid-cols-3 gap-2.5 text-center">
          <div className="kotipoti-glass rounded-2xl p-3.5">
            <p className="text-[10px] text-slate-400">মোট খেলা</p>
            <p className="font-mono-num mt-1 text-sm font-bold text-white">
              {formatBdt(profile?.totalWagered ?? 0, false)}
            </p>
          </div>
          <div className="kotipoti-glass rounded-2xl p-3.5">
            <p className="text-[10px] text-slate-400">মোট জয়</p>
            <p className="font-mono-num mt-1 text-sm font-bold text-emerald-300">
              {formatBdt(profile?.totalWon ?? 0, false)}
            </p>
          </div>
          <div className="kotipoti-glass rounded-2xl p-3.5">
            <p className="text-[10px] text-slate-400">নিট ফলাফল</p>
            <p className={`font-mono-num mt-1 text-sm font-bold ${net >= 0 ? 'text-emerald-300' : 'text-rose-300'}`}>
              {net >= 0 ? '+' : '-'}{formatBdt(Math.abs(net), false)}
            </p>
          </div>
        </div>
      </div>
    );
  }

  const vipInfo = computeVipProgress(profile?.totalWagered ?? 0);

  // Main Member Center Grid (matching attached screenshot + VIP, Gift Code, Free Fire)
  const gridItems = [
    { id: 'vip', label: 'VIP লেভেল', icon: Crown, onClick: () => onOpenVip?.() },
    { id: 'my-rewards', label: 'আমার পুরস্কার', icon: Gift, onClick: () => onOpenMyRewards?.() },
    { id: 'gift', label: 'গিফট কোড', icon: Gift, onClick: () => onOpenGiftCode?.() },
    { id: 'ff', label: 'ফ্রি ফায়ার', icon: Swords, onClick: () => onOpenFreeFire?.() },
    { id: 'play', label: 'খেলার ইতিহাস', icon: History, onClick: () => setSection('history') },
    { id: 'pnl', label: 'লাভ এবং লস', icon: TrendingUp, onClick: () => setSection('pnl') },
    { id: 'dep', label: 'জমা রেকর্ড', icon: FileText, onClick: () => onOpenWallet('records') },
    { id: 'wdr', label: 'উত্তোলন রেকর্ড', icon: CreditCard, onClick: () => onOpenWallet('records') },
    { id: 'tx', label: 'লেনদেনের ইতিহাস', icon: FileText, onClick: () => onOpenWallet('records') },
    { id: 'acc', label: 'আমার অ্যাকাউন্ট', icon: User, onClick: () => setSection('security') },
    { id: 'sec', label: 'সুরক্ষা কেন্দ্র', icon: Shield, onClick: () => setSection('security') },
    { id: 'invite', label: 'বন্ধুদের আমন্ত্রণ', icon: UserPlus, onClick: onNavigateRewards },
    { id: 'mail', label: 'মেইল', icon: Mail, onClick: () => showToast(`মোট ${walletRequests.length}টি আপডেট ও ${transactions.length}টি লেনদেন`) },
    { id: 'fb', label: 'পরামর্শ', icon: MessageSquare, onClick: () => (onOpenFeedback ? onOpenFeedback() : onOpenSupport()) },
    { id: 'dl', label: 'অ্যাপ ডাউনলোড', icon: Download, onClick: onOpenDownload },
    { id: 'cs', label: 'কাস্টমার সার্ভিস', icon: Headphones, onClick: onOpenSupport },
    { id: 'faq', label: 'সাহায্য কেন্দ্র', icon: HelpCircle, onClick: onOpenFaq },
    { id: 'out', label: 'লগআউট', icon: LogOut, onClick: () => void logout(), danger: true },
  ];

  return (
    <div className="space-y-4 pb-6">
      {/* Member Header Card (matching attached screenshot) */}
      <section className="rounded-3xl border border-[#F59E0B]/35 bg-gradient-to-br from-[#F1F5F9] via-[#E2E8F0] to-[#CBD5E1] p-4 text-[#0F172A] shadow-xl">
        <div className="flex items-center gap-3.5">
          <img
            src={KOTIPOTI_ASSETS.logo}
            alt="সদস্য"
            className="h-14 w-14 shrink-0 rounded-full border-2 border-[#B45309] object-cover"
          />
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <h1 className="truncate text-base font-extrabold text-[#0F172A]">
                {profile?.displayName}
              </h1>
              <button
                type="button"
                onClick={() => void handleCopyUid()}
                aria-label="UID কপি করুন"
                className="text-slate-600 hover:text-black"
              >
                <Copy className="h-3.5 w-3.5" />
              </button>
            </div>
            <p className="text-[11px] text-slate-600">
              যোগদান: {new Date(profile?.joinedAtIso ?? Date.now()).toLocaleDateString()} · {profile?.tier}
            </p>
          </div>
          <button
            type="button"
            onClick={() => void refreshBalance()}
            aria-label="ব্যালেন্স রিফ্রেশ"
            className="flex h-8 w-8 items-center justify-center rounded-full bg-white/80 text-slate-700"
          >
            <RefreshCw className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-3 flex items-baseline justify-between">
          <span className="font-mono-num text-2xl font-extrabold text-[#0F172A]">
            {formatBdt(profile?.demoBalance ?? 0)}
          </span>
          <span className="text-[10px] font-semibold text-slate-600">
            ভার্চুয়াল ব্যালেন্স
          </span>
        </div>

        <div className="mt-3 grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={() => onOpenWallet('deposit')}
            className="rounded-full border border-slate-300 bg-white py-2 text-xs font-bold text-[#0F172A] shadow-sm hover:bg-slate-50"
          >
            জমা দিন
          </button>
          <button
            type="button"
            onClick={() => onOpenWallet('withdraw')}
            className="rounded-full border border-slate-300 bg-white py-2 text-xs font-bold text-[#0F172A] shadow-sm hover:bg-slate-50"
          >
            উত্তোলন
          </button>
          <button
            type="button"
            onClick={() => setSection('security')}
            className="rounded-full border border-slate-300 bg-white py-2 text-xs font-bold text-[#0F172A] shadow-sm hover:bg-slate-50"
          >
            আমার কার্ড
          </button>
        </div>

        {/* Real VIP Progress Strip */}
        <button
          type="button"
          onClick={() => onOpenVip?.()}
          className="mt-3 block w-full rounded-2xl bg-gradient-to-r from-[#F59E0B] via-[#EA580C] to-[#9A3412] p-3 text-left text-white shadow"
        >
          <div className="flex items-center justify-between text-[11px] font-black">
            <span className="inline-flex items-center gap-1.5">
              <Crown className="h-4 w-4 text-[#FEF08A]" />
              {vipInfo.current.name} · {vipInfo.current.tierLabel}
            </span>
            <span className="font-mono-num text-[#FEF08A]">{vipInfo.progressPct}%</span>
          </div>
          <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-black/30">
            <div
              className="h-full rounded-full bg-[#FEF08A]"
              style={{ width: `${vipInfo.progressPct}%` }}
            />
          </div>
          <p className="mt-1 text-[9px] text-amber-50">
            EXP: {vipInfo.exp.toLocaleString('en-IN')}
            {vipInfo.next ? ` / ${vipInfo.next.expRequired.toLocaleString('en-IN')} (${vipInfo.next.name} পুরস্কার: ৳${vipInfo.next.levelUpBonus})` : ' (সর্বোচ্চ VIP লেভেল!)'}
          </p>
        </button>
      </section>

      {/* Turnover Progress Card (when bonus turnover is active) */}
      {(() => {
        const ts = getTurnoverStatus(
          profile?.turnoverRequired ?? 0,
          profile?.turnoverCompleted ?? 0,
        );
        if (ts.required <= 0) return null;
        return (
          <section className="kotipoti-glass space-y-2 rounded-2xl border-[#F59E0B]/35 p-3.5 text-xs">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 font-bold text-[#FDE68A]">
                <Lock className="h-3.5 w-3.5" />
                {ts.canWithdraw ? 'টার্নওভার সম্পন্ন' : 'বোনাস টার্নওভার বাকি'}
              </span>
              <span className="font-mono-num font-bold text-[#22D3EE]">{ts.progressPct}%</span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-black/40">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#F59E0B] to-[#10B981]"
                style={{ width: `${ts.progressPct}%` }}
              />
            </div>
            <div className="flex justify-between text-[10px] text-slate-300">
              <span>খেলা: {formatBdt(ts.completed, false)} / {formatBdt(ts.required, false)}</span>
              <span className={ts.canWithdraw ? 'text-emerald-300' : 'text-amber-300'}>
                বাকি: {formatBdt(ts.remaining, false)}
              </span>
            </div>
          </section>
        );
      })()}

      {/* Cloud Sync or Admin Shortcut */}
      {isAdmin ? (
        <button
          type="button"
          onClick={() => setAdminModalOpen(true)}
          className="kotipoti-gold-btn flex min-h-[44px] w-full items-center justify-center gap-2 rounded-2xl text-xs font-bold shadow-lg"
        >
          <ShieldCheck className="h-4 w-4" />
          অ্যাডমিন প্যানেল খুলুন
        </button>
      ) : (
        profile?.authSource === 'local-account' && (
          <button
            type="button"
            onClick={() => void signInWithGoogle(false)}
            className="kotipoti-glass flex min-h-[42px] w-full items-center justify-center gap-2 rounded-2xl text-xs font-semibold text-[#22D3EE]"
          >
            <ShieldCheck className="h-4 w-4" />
            Google দিয়ে ক্লাউড সিঙ্ক চালু করুন
          </button>
        )
      )}

      {/* 4x4 Member Center Grid (matching attached screenshot!) */}
      <section className="rounded-3xl border border-white/10 bg-[#0F0E1D] p-4 shadow-xl">
        <div className="mb-3 inline-flex rounded-full bg-white/10 px-3 py-1 text-[11px] font-bold text-[#FDE68A]">
          সদস্য সেন্টার
        </div>
        <div className="grid grid-cols-4 gap-x-2 gap-y-4 text-center">
          {gridItems.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={item.onClick}
                className="flex flex-col items-center gap-1.5 text-center transition-transform active:scale-95"
              >
                <span
                  className={`flex h-11 w-11 items-center justify-center rounded-full border ${
                    item.danger
                      ? 'border-rose-400/40 bg-rose-500/10 text-rose-300'
                      : 'border-[#F59E0B]/40 bg-[#F59E0B]/10 text-[#FDE68A]'
                  }`}
                >
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <span className="line-clamp-2 text-[10px] leading-tight text-slate-200">
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
