import { useMemo, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Check,
  ChevronRight,
  Clock,
  Copy,
  Crown,
  Download,
  Gift,
  Globe,
  Headphones,
  HelpCircle,
  LogOut,
  Search,
  Server,
  ShieldCheck,
  Star,
  Ticket,
  Trophy,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { useKotipoti } from '../../context/KotipotiContext';
import {
  DRAWER_LINKS,
  KOTIPOTI_ASSETS,
  MODULE_ITEMS,
  PRESET_AMOUNTS,
  WALLET_METHODS,
  type KotipotiModuleItem,
  type PlayableGameId,
} from '../../data/kotipotiData';
import { formatBdt, sanitizeDemoAmount } from '../../utils/kotipotiFormat';
import { maskWithdrawHistoryNumber } from '../../utils/referralAndWallet';
import { parseWalletNumberPool, pickRotatingWalletNumber } from '../../utils/walletPool';

export type KotipotiRoute =
  | 'home'
  | 'games'
  | 'sports-pick'
  | 'free-games'
  | 'deposit'
  | 'withdraw'
  | 'wallet-records'
  | 'promotions'
  | 'rewards'
  | 'profile'
  | 'security'
  | 'sports'
  | 'draw'
  | 'architecture'
  | 'gift-code'
  | 'vip'
  | 'my-rewards'
  | 'free-fire'
  | 'feedback';

export type InfoModalType = 'favorites' | 'recent' | 'support' | 'faq' | 'download' | null;

/* ────────────────────── Slide-Out Navigation Drawer ────────────────────── */

interface KotipotiDrawerProps {
  open: boolean;
  onClose: () => void;
  onNavigate: (route: KotipotiRoute) => void;
  onOpenWallet: (tab?: 'deposit' | 'withdraw' | 'records') => void;
  onOpenInfo: (type: Exclude<InfoModalType, null>) => void;
  onOpenLiveChat: () => void;
}

function DrawerIcon({ id }: { id: string }) {
  const cls = 'h-4 w-4 text-[#FDE68A]';
  switch (id) {
    case 'lottery':
    case 'opendraw':
      return <Ticket className={cls} />;
    case 'sports':
    case 'free-games':
    case 'free-fire':
      return <Trophy className={cls} />;
    case 'vip':
      return <Crown className={cls} />;
    case 'gift-code':
    case 'my-rewards':
      return <Gift className={cls} />;
    case 'favorites':
      return <Star className={cls} />;
    case 'recent':
      return <Clock className={cls} />;
    case 'wallet':
    case 'withdraw':
      return <Wallet className={cls} />;
    case 'wallet-records':
      return <Clock className={cls} />;
    case 'security':
      return <ShieldCheck className={cls} />;
    case 'rewards':
      return <Users className={cls} />;
    case 'server':
      return <Server className={cls} />;
    case 'lang':
      return <Globe className={cls} />;
    case 'support':
    case 'live-chat':
    case 'feedback':
      return <Headphones className={cls} />;
    case 'faq':
      return <HelpCircle className={cls} />;
    default:
      return <LogOut className="h-4 w-4 text-rose-300" />;
  }
}

export function KotipotiDrawer({
  open,
  onClose,
  onNavigate,
  onOpenWallet,
  onOpenInfo,
  onOpenLiveChat,
}: KotipotiDrawerProps) {
  const { profile, setLanguage, logout } = useKotipoti();
  if (!open) return null;
  const isEn = profile?.language === 'en';

  return (
    <div className="fixed inset-0 z-50 flex" role="dialog" aria-modal="true" aria-label="মেনু">
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={onClose} />
      <aside className="relative flex h-full w-[290px] max-w-[85vw] flex-col border-r border-white/15 bg-gradient-to-b from-[#13102B] via-[#0E0D21] to-[#090B16] shadow-2xl">
        <div className="flex items-center justify-between border-b border-white/10 p-4">
          <div className="flex items-center gap-2.5">
            <img
              src={KOTIPOTI_ASSETS.logo}
              alt="কোটিপতি"
              className="h-9 w-9 rounded-xl border border-[#F59E0B]/40 object-cover"
            />
            <div>
              <p className="kotipoti-gold-text text-base font-bold leading-none">কোটিপতি</p>
              <p className="mt-0.5 text-[10px] text-slate-400">{profile?.displayName ?? 'সদস্য'}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="মেনু বন্ধ করুন"
            className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-slate-200 hover:bg-white/20"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <nav className="no-scrollbar flex-1 space-y-1 overflow-y-auto p-3">
          {DRAWER_LINKS.map((link) => {
            const isLogout = link.action === 'logout';
            return (
              <button
                key={link.id}
                type="button"
                onClick={() => {
                  onClose();
                  if (link.route) onNavigate(link.route as KotipotiRoute);
                  else if (link.action === 'wallet') onOpenWallet('deposit');
                  else if (link.action === 'security') onNavigate('security');
                  else if (link.action === 'language') void setLanguage(isEn ? 'bn' : 'en');
                  else if (link.action === 'logout') void logout();
                  else if (link.action === 'live-chat' || link.action === 'support') onOpenLiveChat();
                  else if (
                    link.action === 'favorites' ||
                    link.action === 'recent' ||
                    link.action === 'faq' ||
                    link.action === 'download'
                  ) {
                    onOpenInfo(link.action);
                  }
                }}
                className={`flex min-h-[42px] w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs font-semibold transition-colors ${
                  isLogout
                    ? 'mt-2 border border-rose-500/25 bg-rose-500/10 text-rose-200 hover:bg-rose-500/20'
                    : 'text-slate-200 hover:bg-white/10 hover:text-white'
                }`}
              >
                <span className="flex items-center gap-3">
                  <DrawerIcon id={link.id} />
                  {isEn ? link.labelEn : link.labelBn}
                </span>
                <ChevronRight className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
              </button>
            );
          })}
        </nav>

        <div className="border-t border-white/10 p-3 text-center text-[10px] text-slate-400">
          ভার্চুয়াল পয়েন্টস ও ফ্রি-টু-প্লে প্ল্যাটফর্ম
        </div>
      </aside>
    </div>
  );
}

/* ────────────────────── Deposit / Withdraw / Records Wallet Modal ────────────────────── */

interface WalletDepositModalProps {
  open: boolean;
  initialTab?: 'deposit' | 'withdraw' | 'records';
  onClose: () => void;
}

export function WalletDepositModal({
  open,
  initialTab = 'deposit',
  onClose,
}: WalletDepositModalProps) {
  const {
    profile,
    appSettings,
    walletRequests,
    submitDepositRequest,
    submitWithdrawRequest,
    showToast,
  } = useKotipoti();

  const [tab, setTab] = useState<'deposit' | 'withdraw' | 'records'>(initialTab);
  const [selectedId, setSelectedId] = useState<'bkash' | 'nagad' | 'rocket' | 'upay'>('bkash');
  const [amountInput, setAmountInput] = useState('300');
  const [trxId, setTrxId] = useState('');
  const [withdrawAccount, setWithdrawAccount] = useState(profile?.boundWalletNumber || '');
  const [step, setStep] = useState<'form' | 'voucher'>('form');
  const [copied, setCopied] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const activeMethodObj = WALLET_METHODS.find((m) => m.id === selectedId) ?? WALLET_METHODS[0];
  const primaryNumber =
    selectedId === 'bkash'
      ? appSettings.bkashNumber
      : selectedId === 'nagad'
        ? appSettings.nagadNumber
        : selectedId === 'rocket'
          ? appSettings.rocketNumber
          : appSettings.upayNumber;
  const poolRaw =
    selectedId === 'bkash'
      ? appSettings.bkashNumbersPool
      : selectedId === 'nagad'
        ? appSettings.nagadNumbersPool
        : selectedId === 'rocket'
          ? appSettings.rocketNumbersPool
          : appSettings.upayNumbersPool;

  const pickedSlot = useMemo(() => {
    const pool = parseWalletNumberPool(primaryNumber, poolRaw);
    return pickRotatingWalletNumber(pool, primaryNumber);
    // Re-roll intentionally when modal opens or user switches payment method
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, selectedId, primaryNumber, poolRaw]);

  if (!open) return null;

  const parsedAmount = sanitizeDemoAmount(amountInput);
  const channelNumber = pickedSlot.number;

  async function handleCopyChannel() {
    try {
      await navigator.clipboard.writeText(channelNumber);
      setCopied(true);
      showToast(`${activeMethodObj.name} নম্বর কপি হয়েছে!`);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      showToast(channelNumber);
    }
  }

  async function handleSubmitDeposit() {
    setFormError(null);
    setSubmitting(true);
    const annotatedTrx =
      pickedSlot.totalSlots > 1
        ? `${trxId.trim()} [To:${channelNumber}]`
        : trxId;
    const res = await submitDepositRequest({
      method: activeMethodObj.name,
      amount: parsedAmount,
      trxId: annotatedTrx,
    });
    setSubmitting(false);
    if (!res.ok) {
      setFormError(res.message);
      return;
    }
    setTrxId('');
    setStep('form');
    setTab('records');
  }

  async function handleSubmitWithdraw() {
    setFormError(null);
    setSubmitting(true);
    const res = await submitWithdrawRequest({
      method: activeMethodObj.name,
      amount: parsedAmount,
      accountNumber: withdrawAccount || profile?.boundWalletNumber || '',
    });
    setSubmitting(false);
    if (!res.ok) {
      setFormError(res.message);
      return;
    }
    setTab('records');
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="জমা ও উত্তোলন ওয়ালেট"
    >
      <div className="absolute inset-0 bg-black/75 backdrop-blur-sm" onClick={onClose} />
      <div className="relative flex max-h-[90vh] w-full max-w-[440px] flex-col overflow-hidden rounded-t-3xl border border-[#F59E0B]/35 bg-[#100F24] shadow-2xl sm:rounded-3xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 bg-[#171336] p-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#FDE68A] to-[#B45309] text-[#090B16]">
              <Wallet className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-white">জমা ও উত্তোলন সেন্টার</h2>
              <p className="text-[10px] text-[#22D3EE]">
                ভার্চুয়াল পয়েন্টস রিকোয়েস্ট · কোনো আসল অর্থ নয়
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="ওয়ালেট বন্ধ করুন"
            className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-slate-200 hover:bg-white/20"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Balance strip */}
        <div className="flex items-center justify-between border-b border-white/10 bg-black/35 px-4 py-3">
          <div>
            <p className="text-[11px] text-slate-400">বর্তমান ব্যালেন্স</p>
            <p className="font-mono-num kotipoti-gold-text text-xl font-bold">
              {formatBdt(profile?.demoBalance ?? 0)}
            </p>
          </div>
          <span className="rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-[10px] text-slate-300">
            সীমা: ৳{appSettings.minDeposit} – ৳{appSettings.maxDeposit.toLocaleString('en-IN')}
          </span>
        </div>

        {/* Tabs */}
        <div className="grid grid-cols-3 border-b border-white/10 p-1">
          {[
            { id: 'deposit', label: 'জমা দিন' },
            { id: 'withdraw', label: 'উত্তোলন' },
            { id: 'records', label: `রেকর্ড (${walletRequests.length})` },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                setTab(t.id as typeof tab);
                setStep('form');
                setFormError(null);
              }}
              className={`rounded-xl py-2 text-xs font-bold transition-colors ${
                tab === t.id ? 'bg-[#6D28D9]/45 text-[#FDE68A]' : 'text-slate-400 hover:text-white'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Body */}
        <div className="no-scrollbar flex-1 space-y-4 overflow-y-auto p-4">
          {tab === 'deposit' && step === 'form' && (
            <>
              <div className="space-y-2">
                <p className="text-xs font-semibold text-slate-200">আমানতের মাধ্যম নির্বাচন করুন</p>
                <div className="grid grid-cols-2 gap-2">
                  {WALLET_METHODS.map((m) => {
                    const active = selectedId === m.id;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setSelectedId(m.id)}
                        className={`flex min-h-[46px] items-center justify-center gap-2 rounded-xl border px-3 py-2 text-xs font-bold transition-all ${
                          active
                            ? 'border-[#F59E0B] bg-[#251A42] text-[#FDE68A]'
                            : 'border-white/10 bg-black/30 text-slate-300 hover:border-white/25'
                        }`}
                      >
                        {m.badgeImg ? (
                          <img src={m.badgeImg} alt="" className="h-5 w-5 rounded-md object-cover" />
                        ) : (
                          <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: m.accent }} />
                        )}
                        {m.shortLabel}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-semibold text-slate-200">
                  জমা পরিমাণ (৳{appSettings.minDeposit} – ৳{appSettings.maxDeposit.toLocaleString('en-IN')})
                </p>
                <input
                  type="number"
                  min={appSettings.minDeposit}
                  max={appSettings.maxDeposit}
                  value={amountInput}
                  onChange={(e) => setAmountInput(e.target.value)}
                  className="font-mono-num w-full rounded-xl border border-white/15 bg-black/40 px-3.5 py-2.5 text-sm font-bold text-white outline-none focus:border-[#F59E0B]"
                />
                <div className="grid grid-cols-4 gap-2">
                  {PRESET_AMOUNTS.map((amt) => (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => setAmountInput(String(amt))}
                      className={`font-mono-num rounded-lg border py-2 text-center text-xs font-bold ${
                        parsedAmount === amt
                          ? 'border-[#F59E0B] bg-[#F59E0B]/20 text-[#FDE68A]'
                          : 'border-white/10 bg-black/30 text-slate-300'
                      }`}
                    >
                      {amt.toLocaleString('en-IN')}
                    </button>
                  ))}
                </div>
              </div>

              {formError && <p className="text-xs text-rose-300">{formError}</p>}

              <button
                type="button"
                disabled={parsedAmount < appSettings.minDeposit}
                onClick={() => setStep('voucher')}
                className="kotipoti-gold-btn min-h-[46px] w-full rounded-full text-sm font-bold disabled:opacity-50"
              >
                পরবর্তী ধাপ — {formatBdt(parsedAmount, false)}
              </button>
            </>
          )}

          {tab === 'deposit' && step === 'voucher' && (
            <div className="space-y-4">
              <div className="rounded-2xl border border-[#F59E0B]/35 bg-[#1B1538] p-4 space-y-2">
                <div className="flex items-center justify-between text-xs text-slate-300">
                  <span>{activeMethodObj.name} ওয়ালেট নম্বর (অ্যাডমিন সেটিংস)</span>
                  <span className="font-mono-num font-bold text-[#FDE68A]">
                    BDT {parsedAmount.toLocaleString('en-IN')}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2 rounded-xl border border-white/15 bg-black/40 px-3 py-2.5">
                  <span className="font-mono-num text-base font-bold text-white">
                    {channelNumber}
                  </span>
                  <button
                    type="button"
                    onClick={() => void handleCopyChannel()}
                    className="inline-flex items-center gap-1 rounded-lg bg-[#6D28D9] px-2.5 py-1.5 text-[11px] font-bold text-white"
                  >
                    {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                    {copied ? 'কপি হয়েছে' : 'কপি'}
                  </button>
                </div>
                <p className="text-[10px] text-amber-200">
                  সিমুলেটেড ভার্চুয়াল রিকোয়েস্ট — আসল টাকা পাঠাবেন না। শুধু একটি রেফারেন্স/TrxID দিন।
                </p>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="trx-id-input" className="text-xs font-semibold text-slate-200">
                  TrxID / রেফারেন্স নম্বর দিন *
                </label>
                <input
                  id="trx-id-input"
                  type="text"
                  value={trxId}
                  onChange={(e) => setTrxId(e.target.value)}
                  placeholder="যেমন: REQ2026ABC1"
                  className="w-full rounded-xl border border-white/15 bg-black/40 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-[#F59E0B] focus:outline-none"
                />
              </div>

              {formError && <p className="text-xs text-rose-300">{formError}</p>}

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setStep('form')}
                  className="min-h-[44px] rounded-full border border-white/15 px-4 text-xs font-semibold text-slate-200"
                >
                  পিছনে
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => void handleSubmitDeposit()}
                  className="kotipoti-gold-btn min-h-[44px] flex-1 rounded-full text-sm font-bold disabled:opacity-60"
                >
                  {submitting ? 'জমা হচ্ছে...' : 'রিকোয়েস্ট নিশ্চিত করুন'}
                </button>
              </div>
            </div>
          )}

          {tab === 'withdraw' && (
            <div className="space-y-4">
              <div className="space-y-2">
                <p className="text-xs font-semibold text-slate-200">উত্তোলন মাধ্যম</p>
                <div className="grid grid-cols-2 gap-2">
                  {WALLET_METHODS.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setSelectedId(m.id)}
                      className={`min-h-[42px] rounded-xl border text-xs font-bold ${
                        selectedId === m.id
                          ? 'border-[#F59E0B] bg-[#251A42] text-[#FDE68A]'
                          : 'border-white/10 bg-black/30 text-slate-300'
                      }`}
                    >
                      {m.shortLabel}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-200">রিসিভার ওয়ালেট নম্বর</label>
                <input
                  type="tel"
                  value={withdrawAccount}
                  onChange={(e) => setWithdrawAccount(e.target.value)}
                  placeholder="01XXXXXXXXX"
                  className="w-full rounded-xl border border-white/15 bg-black/40 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-[#F59E0B] focus:outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-200">
                  উত্তোলনের পরিমাণ (সর্বনিম্ন ৳{appSettings.minWithdraw})
                </label>
                <input
                  type="number"
                  value={amountInput}
                  onChange={(e) => setAmountInput(e.target.value)}
                  className="font-mono-num w-full rounded-xl border border-white/15 bg-black/40 px-3.5 py-2.5 text-sm font-bold text-white focus:border-[#F59E0B] focus:outline-none"
                />
              </div>

              {formError && <p className="text-xs text-rose-300">{formError}</p>}

              <button
                type="button"
                disabled={submitting}
                onClick={() => void handleSubmitWithdraw()}
                className="kotipoti-gold-btn min-h-[46px] w-full rounded-full text-sm font-bold disabled:opacity-60"
              >
                {submitting ? 'জমা হচ্ছে...' : 'উত্তোলন রিকোয়েস্ট পাঠান'}
              </button>
            </div>
          )}

          {tab === 'records' && (
            <div className="divide-y divide-white/10">
              {walletRequests.length === 0 ? (
                <p className="py-10 text-center text-xs text-slate-400">
                  এখনো কোনো জমা বা উত্তোলন রিকোয়েস্ট নেই।
                </p>
              ) : (
                walletRequests.map((r) => (
                  <div key={r.id} className="flex items-center justify-between gap-3 py-3">
                    <div className="flex items-start gap-2.5 min-w-0">
                      <div
                        className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                          r.requestType === 'deposit'
                            ? 'bg-emerald-500/15 text-emerald-300'
                            : 'bg-sky-500/15 text-sky-300'
                        }`}
                      >
                        {r.requestType === 'deposit' ? (
                          <ArrowDownLeft className="h-4 w-4" />
                        ) : (
                          <ArrowUpRight className="h-4 w-4" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-xs font-bold text-white">
                          {r.requestType === 'deposit' ? 'ডিপোজিট' : 'উত্তোলন'} · {r.method}
                        </p>
                        <p className="font-mono-num truncate text-[10px] text-slate-400">
                          {r.requestType === 'withdraw'
                            ? maskWithdrawHistoryNumber(r.accountNumber || '')
                            : r.trxId
                              ? `TrxID: ${r.trxId}`
                              : r.accountNumber
                                ? maskWithdrawHistoryNumber(r.accountNumber)
                                : ''}{' '}
                          · {new Date(r.createdAtIso).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="font-mono-num text-xs font-bold text-[#FDE68A]">
                        {formatBdt(r.amount, false)}
                      </p>
                      <span
                        className={`inline-block rounded-full px-2 py-0.5 text-[9px] font-bold ${
                          r.status === 'approved'
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : r.status === 'rejected'
                              ? 'bg-rose-500/20 text-rose-300'
                              : 'bg-amber-500/20 text-amber-200'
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
          )}
        </div>
      </div>
    </div>
  );
}

/* ────────────────────── Item Detail Preview Modal ────────────────────── */

interface ItemDetailModalProps {
  item: KotipotiModuleItem | null;
  onClose: () => void;
  onOpenGame: (gameId: PlayableGameId) => void;
  onOpenSportsHub: () => void;
  onOpenDrawStudio: () => void;
}

export function ItemDetailModal({
  item,
  onClose,
  onOpenGame,
  onOpenSportsHub,
  onOpenDrawStudio,
}: ItemDetailModalProps) {
  const { favorites, toggleFavorite } = useKotipoti();
  if (!item) return null;
  const isFav = favorites.includes(item.id);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true">
      <div className="absolute inset-0 bg-black/75 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-[380px] overflow-hidden rounded-3xl border border-white/15 bg-[#121026] shadow-2xl">
        <div
          className="relative flex h-40 flex-col items-center justify-center overflow-hidden p-4 text-center"
          style={{
            background: `linear-gradient(155deg, ${item.accentFrom} 0%, ${item.accentTo} 100%)`,
          }}
        >
          {item.image && (
            <img src={item.image} alt="" className="absolute inset-0 h-full w-full object-cover opacity-50" />
          )}
          <div className="absolute inset-0 bg-black/35" />
          <button
            type="button"
            onClick={onClose}
            aria-label="বন্ধ করুন"
            className="absolute right-3 top-3 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-black/55 text-white"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
          <div className="relative z-10">
            <Crown className="mx-auto h-9 w-9 text-[#FDE68A]" aria-hidden="true" />
            <h2 className="mt-1.5 text-lg font-bold text-white">{item.titleBn}</h2>
            <p className="text-[11px] text-slate-200">{item.provider}</p>
          </div>
        </div>

        <div className="space-y-4 p-5">
          <p className="text-xs leading-relaxed text-slate-200">{item.descriptionBn}</p>
          <p className="text-[11px] text-[#22D3EE]">{item.rtpNote}</p>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => void toggleFavorite(item)}
              className={`inline-flex min-h-[42px] shrink-0 items-center gap-1.5 rounded-full border px-4 text-xs font-semibold ${
                isFav ? 'border-[#F59E0B] bg-[#F59E0B]/15 text-[#FDE68A]' : 'border-white/15 bg-white/5 text-slate-200'
              }`}
            >
              <Star className={`h-3.5 w-3.5 ${isFav ? 'fill-[#F59E0B]' : ''}`} aria-hidden="true" />
              {isFav ? 'পছন্দিত' : 'পছন্দ'}
            </button>

            <button
              type="button"
              onClick={() => {
                onClose();
                if (item.gameId) onOpenGame(item.gameId);
                else if (item.isSportsHub) onOpenSportsHub();
                else if (item.isDrawStudio) onOpenDrawStudio();
              }}
              className="kotipoti-gold-btn min-h-[42px] flex-1 rounded-full text-xs font-bold"
            >
              {item.gameId ? 'এখনই খেলুন' : item.isSportsHub ? 'ম্যাচ সেন্টার খুলুন' : 'ওপেন ড্র খুলুন'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ────────────────────── Search Modal ────────────────────── */

export function SearchModal({
  open,
  onClose,
  onSelectItem,
}: {
  open: boolean;
  onClose: () => void;
  onSelectItem: (item: KotipotiModuleItem) => void;
}) {
  const [query, setQuery] = useState('');
  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return MODULE_ITEMS;
    return MODULE_ITEMS.filter(
      (i) =>
        i.titleBn.toLowerCase().includes(q) ||
        i.titleEn.toLowerCase().includes(q) ||
        i.category.toLowerCase().includes(q),
    );
  }, [query]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center p-4 pt-16" role="dialog" aria-modal="true">
      <div className="absolute inset-0 bg-black/75 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-[440px] overflow-hidden rounded-2xl border border-white/15 bg-[#121026] shadow-2xl">
        <div className="flex items-center gap-2 border-b border-white/10 p-3">
          <Search className="h-4 w-4 text-slate-400" aria-hidden="true" />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="WinGo, Slot, Crash, Cricket খুঁজুন..."
            className="w-full bg-transparent text-xs text-white placeholder-slate-400 outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="বন্ধ করুন"
            className="flex h-7 w-7 items-center justify-center rounded-full bg-white/10 text-slate-200"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>

        <div className="max-h-[340px] divide-y divide-white/5 overflow-y-auto p-2">
          {results.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onClose();
                onSelectItem(item);
              }}
              className="flex w-full items-center justify-between gap-3 rounded-xl p-2.5 text-left hover:bg-white/10"
            >
              <div className="min-w-0">
                <p className="truncate text-xs font-bold text-white">{item.titleBn}</p>
                <p className="truncate text-[10px] text-slate-400">{item.titleEn} · {item.provider}</p>
              </div>
              <ChevronRight className="h-4 w-4 shrink-0 text-slate-500" aria-hidden="true" />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ────────────────────── Info / Favorites / Support Modal ────────────────────── */

export function InfoModal({
  type,
  onClose,
  onSelectItem,
}: {
  type: InfoModalType;
  onClose: () => void;
  onSelectItem: (item: KotipotiModuleItem) => void;
}) {
  const { favorites, recentIds, showToast } = useKotipoti();
  if (!type) return null;

  const titles: Record<Exclude<InfoModalType, null>, string> = {
    favorites: 'পছন্দের তালিকা',
    recent: 'সাম্প্রতিক খেলা',
    support: 'গ্রাহক সেবা',
    faq: 'সাধারণ জিজ্ঞাসা (FAQ)',
    download: 'অ্যাপ ডাউনলোড',
  };

  const listItems =
    type === 'favorites'
      ? MODULE_ITEMS.filter((m) => favorites.includes(m.id))
      : type === 'recent'
        ? recentIds.map((id) => MODULE_ITEMS.find((m) => m.id === id)).filter((x): x is KotipotiModuleItem => Boolean(x))
        : [];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true">
      <div className="absolute inset-0 bg-black/75 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-[400px] overflow-hidden rounded-3xl border border-white/15 bg-[#121026] shadow-2xl">
        <div className="flex items-center justify-between border-b border-white/10 p-4">
          <h2 className="text-sm font-bold text-[#FDE68A]">{titles[type]}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="বন্ধ করুন"
            className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-slate-200"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
        <div className="max-h-[65vh] space-y-3 overflow-y-auto p-4 text-xs text-slate-200">
          {(type === 'favorites' || type === 'recent') &&
            (listItems.length === 0 ? (
              <p className="py-6 text-center text-slate-400">তালিকাটি খালি।</p>
            ) : (
              listItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    onClose();
                    onSelectItem(item);
                  }}
                  className="flex w-full items-center justify-between rounded-xl border border-white/10 bg-black/30 p-3 text-left"
                >
                  <div>
                    <p className="font-bold text-white">{item.titleBn}</p>
                    <p className="text-[10px] text-slate-400">{item.provider}</p>
                  </div>
                  <ChevronRight className="h-4 w-4 text-slate-400" />
                </button>
              ))
            ))}
          {type === 'support' && (
            <div className="space-y-3">
              <p>যেকোনো সহায়তার জন্য অ্যাডমিন সাপোর্ট ডেস্কে যোগাযোগ করুন।</p>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  showToast('সাপোর্ট বার্তা পাঠানো হয়েছে।');
                }}
                className="kotipoti-gold-btn min-h-[42px] w-full rounded-full font-bold"
              >
                সহায়তা রিকোয়েস্ট পাঠান
              </button>
            </div>
          )}
          {type === 'faq' && (
            <div className="space-y-2.5">
              <div className="rounded-xl border border-white/10 bg-black/30 p-3">
                <p className="font-bold text-[#FDE68A]">নতুন একাউন্টে ব্যালেন্স কত থাকে?</p>
                <p className="mt-1 text-slate-300">নতুন একাউন্টে কোনো ডেমো বা ফ্রি বোনাস দেওয়া হয় না।</p>
              </div>
              <div className="rounded-xl border border-white/10 bg-black/30 p-3">
                <p className="font-bold text-[#FDE68A]">Deposit / Withdraw কীভাবে কাজ করে?</p>
                <p className="mt-1 text-slate-300">এটি একটি ভার্চুয়াল পয়েন্টস রিকোয়েস্ট সিস্টেম। রিকোয়েস্ট পাঠালে অ্যাডমিন প্যানেল থেকে অনুমোদন করার পর ব্যালেন্স আপডেট হয়।</p>
              </div>
            </div>
          )}
          {type === 'download' && (
            <div className="space-y-3 text-center">
              <img src={KOTIPOTI_ASSETS.logo} alt="" className="mx-auto h-16 w-16 rounded-2xl border border-[#F59E0B]/40 object-cover" />
              <p>ব্রাউজার মেনু থেকে Add to Home Screen ব্যবহার করে অ্যাপের মতো ব্যবহার করুন।</p>
              <button
                type="button"
                onClick={onClose}
                className="kotipoti-gold-btn min-h-[42px] w-full rounded-full font-bold"
              >
                <Download className="mr-1.5 inline h-4 w-4" /> ঠিক আছে
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
