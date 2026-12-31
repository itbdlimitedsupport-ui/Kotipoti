import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  Check,
  Gamepad2,
  Gift,
  ImagePlus,
  MessageSquare,
  Plus,
  RefreshCw,
  RotateCcw,
  Save,
  Send,
  Settings,
  ShieldCheck,
  SlidersHorizontal,
  Trash2,
  Trophy,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { useKotipoti } from '../../context/KotipotiContext';
import {
  ADMIN_EMAIL,
  MODULE_ITEMS,
  type BannerActionType,
  type PlayableGameId,
} from '../../data/kotipotiData';
import { parseWalletNumberPool } from '../../utils/walletPool';
import {
  markThreadRead,
  sendSupportMessage,
  subscribeAllSupportThreads,
  subscribeSupportMessages,
  type CloudAppSettings,
  type CloudBanner,
  type CloudSportsMatch,
  type CloudSupportMessage,
  type CloudSupportThread,
  type SportsType,
} from '../../firebase/kotipotiSync';
import { formatBdt, getTurnoverStatus } from '../../utils/kotipotiFormat';
import {
  buildCricketPresetMarkets,
  buildFootballPresetMarkets,
  parseCustomMarketsJson,
  stringifyCustomMarkets,
  type AdminCustomMarket,
} from '../../utils/sportsAdminMarkets';
import {
  clampCrashMaxMultiplier,
  clampWinRate,
  parseGameWinRates,
  serializeGameWinRates,
} from '../../utils/gameWinRate';

const ALL_GAMES: { id: PlayableGameId; label: string }[] = Array.from(
  new Map(
    MODULE_ITEMS.filter((m): m is typeof m & { gameId: PlayableGameId } => Boolean(m.gameId)).map(
      (m) => [m.gameId, { id: m.gameId, label: `${m.titleBn} (${m.titleEn})` }],
    ),
  ).values(),
);

export function AdminPanelModal() {
  const {
    adminModalOpen,
    setAdminModalOpen,
    isAdmin,
    signInWithGoogle,
    appSettings,
    banners,
    adminUsers,
    adminRequests,
    adminReferralClaims,
    sportsMatches,
    autoSportsLoading,
    refreshAutoSports,
    adminLoading,
    adminRefresh,
    adminSaveSettings,
    adminSaveBanner,
    adminDeleteBanner,
    adminSeedDefaultBanners,
    adminReviewRequest,
    adminReviewReferral,
    adminAdjustBalance,
    adminResetUserTurnover,
    adminCreateMatch,
    adminUpdateMatch,
    adminSettleMatch,
    adminDeleteMatch,
    giftCodes,
    ffTournaments,
    adminFfRegistrations,
    feedbacks,
    latestWinners,
    adminSaveGiftCode,
    adminDeleteGiftCode,
    adminSaveTournament,
    adminDeleteTournament,
    adminAwardTournamentWinner,
    adminMarkFeedbackReviewed,
    adminDeleteFeedback,
    adminSaveWinner,
    adminDeleteWinner,
  } = useKotipoti();

  const [tab, setTab] = useState<
    | 'overview'
    | 'banners'
    | 'chat'
    | 'matches'
    | 'channels'
    | 'requests'
    | 'users'
    | 'games'
    | 'gift'
    | 'tournaments'
    | 'feedback'
    | 'winners'
    | 'winrate'
  >('overview');
  const [draft, setDraft] = useState<CloudAppSettings>(appSettings);
  const [winRateSearch, setWinRateSearch] = useState('');
  const [search, setSearch] = useState('');
  const [adjustUid, setAdjustUid] = useState<string | null>(null);
  const [adjustAmount, setAdjustAmount] = useState('');

  // Banner CRUD draft state
  const [bnEditId, setBnEditId] = useState<string | null>(null);
  const [bnTitle, setBnTitle] = useState('');
  const [bnUrl, setBnUrl] = useState('');
  const [bnAction, setBnAction] = useState<BannerActionType>('deposit');
  const [bnOrder, setBnOrder] = useState('1');
  const [bnActive, setBnActive] = useState(true);

  // Live Chat state
  const [chatThreads, setChatThreads] = useState<CloudSupportThread[]>([]);
  const [activeThreadId, setActiveThreadId] = useState<string | null>(null);
  const [chatMessages, setChatMessages] = useState<CloudSupportMessage[]>([]);
  const [chatDraft, setChatDraft] = useState('');
  const [chatSending, setChatSending] = useState(false);
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  // New match draft
  const [mSport, setMSport] = useState<SportsType>('cricket');
  const [mLeague, setMLeague] = useState('');
  const [mHome, setMHome] = useState('');
  const [mAway, setMAway] = useState('');
  const [mKickoff, setMKickoff] = useState('');
  const [mLiveScore, setMLiveScore] = useState('');
  const [mNote, setMNote] = useState('');
  const [mHomeOdd, setMHomeOdd] = useState('1.85');
  const [mDrawOdd, setMDrawOdd] = useState('0');
  const [mAwayOdd, setMAwayOdd] = useState('2.05');
  const [mPresetMarkets, setMPresetMarkets] = useState<AdminCustomMarket[]>([]);
  const [oddEdits, setOddEdits] = useState<
    Record<string, { h: string; d: string; a: string; score: string; note: string; kickoff: string }>
  >({});
  const [mkEditorId, setMkEditorId] = useState<string | null>(null);
  const [mkDrafts, setMkDrafts] = useState<AdminCustomMarket[]>([]);

  // Gift Code CRUD draft
  const [gcCode, setGcCode] = useState('');
  const [gcAmount, setGcAmount] = useState('100');
  const [gcMax, setGcMax] = useState('50');
  const [gcNote, setGcNote] = useState('');

  // Free Fire Tournament CRUD draft
  const [ffId, setFfId] = useState<string | null>(null);
  const [ffTitle, setFfTitle] = useState('');
  const [ffMode, setFfMode] = useState<'Solo' | 'Duo' | 'Squad'>('Solo');
  const [ffMap, setFfMap] = useState('Bermuda');
  const [ffFee, setFfFee] = useState('0');
  const [ffPrize, setFfPrize] = useState('1500');
  const [ffSlots, setFfSlots] = useState('48');
  const [ffTime, setFfTime] = useState('রাত ৯:০০টা');
  const [ffRoomId, setFfRoomId] = useState('');
  const [ffRoomPass, setFfRoomPass] = useState('');
  const [ffWinnerPick, setFfWinnerPick] = useState<Record<string, string>>({});
  const [ffWinnerPrize, setFfWinnerPrize] = useState<Record<string, string>>({});

  // Latest Winner CRUD draft
  const [wnName, setWnName] = useState('');
  const [wnGame, setWnGame] = useState('Boxing King');
  const [wnAmount, setWnAmount] = useState('2500');
  const [wnImage, setWnImage] = useState('');

  useEffect(() => {
    setDraft(appSettings);
  }, [appSettings]);

  useEffect(() => {
    if (adminModalOpen && isAdmin) {
      void adminRefresh();
    }
  }, [adminModalOpen, isAdmin, adminRefresh]);

  // Subscribe to all user support chat threads while Admin Panel is open
  useEffect(() => {
    if (!adminModalOpen || !isAdmin) return;
    const unsub = subscribeAllSupportThreads((threads) => {
      setChatThreads(threads);
      setActiveThreadId((prev) => prev ?? (threads[0]?.userId ?? null));
    });
    return () => unsub();
  }, [adminModalOpen, isAdmin]);

  // Subscribe to selected thread messages
  useEffect(() => {
    if (!adminModalOpen || !isAdmin || !activeThreadId) return;
    void markThreadRead(activeThreadId, 'admin');
    const unsub = subscribeSupportMessages(activeThreadId, (msgs) => {
      setChatMessages(msgs);
    });
    return () => unsub();
  }, [adminModalOpen, isAdmin, activeThreadId]);

  useEffect(() => {
    if (tab === 'chat') {
      chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [chatMessages, tab]);

  if (!adminModalOpen) return null;

  const pendingReqs = adminRequests.filter((r) => r.status === 'pending');
  const pendingRefs = adminReferralClaims.filter((c) => c.status === 'pending');
  const unreadChatCount = chatThreads.reduce((acc, t) => acc + Number(t.unreadAdmin ?? 0), 0);
  const activeThread = chatThreads.find((t) => t.userId === activeThreadId) ?? null;
  const totalBalance = adminUsers.reduce((acc, u) => acc + Number(u.demoBalance ?? 0), 0);

  async function handleAdminSendReply(e: FormEvent) {
    e.preventDefault();
    if (!activeThreadId || !chatDraft.trim() || chatSending) return;
    const text = chatDraft.trim();
    setChatDraft('');
    setChatSending(true);
    try {
      await sendSupportMessage({
        threadUserId: activeThreadId,
        userName: activeThread?.userName ?? 'সদস্য',
        userPhone: activeThread?.userPhone,
        senderRole: 'admin',
        senderName: 'কোটিপতি সাপোর্ট অ্যাডমিন',
        text,
      });
    } finally {
      setChatSending(false);
    }
  }
  const filteredUsers = adminUsers.filter((u) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      u.displayName.toLowerCase().includes(q) ||
      u.uid.toLowerCase().includes(q) ||
      (u.email ?? '').toLowerCase().includes(q) ||
      (u.phone ?? '').toLowerCase().includes(q)
    );
  });

  function toggleGame(id: PlayableGameId) {
    setDraft((prev) => {
      const exists = prev.disabledGames.includes(id);
      return {
        ...prev,
        disabledGames: exists
          ? prev.disabledGames.filter((g) => g !== id)
          : [...prev.disabledGames, id],
      };
    });
  }

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center p-2 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="অ্যাডমিন প্যানেল"
    >
      <div className="absolute inset-0 bg-black/85 backdrop-blur-md" onClick={() => setAdminModalOpen(false)} />

      <div className="relative flex max-h-[92vh] w-full max-w-[780px] flex-col overflow-hidden rounded-3xl border border-[#F59E0B]/45 bg-[#0D0B1D] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 bg-[#171234] px-4 py-3.5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#FDE68A] to-[#B45309] text-[#090B16]">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h2 className="kotipoti-gold-text text-base font-bold">কোটিপতি অ্যাডমিন প্যানেল</h2>
              <p className="text-[10px] text-slate-300">
                {isAdmin ? `সত্যায়িত অ্যাডমিন: ${ADMIN_EMAIL}` : 'অ্যাডমিন প্রবেশাধিকার যাচাই প্রয়োজন'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {isAdmin && (
              <button
                type="button"
                onClick={() => void adminRefresh()}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-[#22D3EE]"
                aria-label="রিফ্রেশ"
              >
                <RefreshCw className={`h-4 w-4 ${adminLoading ? 'animate-spin' : ''}`} />
              </button>
            )}
            <button
              type="button"
              onClick={() => setAdminModalOpen(false)}
              aria-label="বন্ধ করুন"
              className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-slate-200"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Auth Gate if not signed in as verified Admin */}
        {!isAdmin ? (
          <div className="space-y-4 p-6 text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-[#F59E0B]/40 bg-[#1B1538] text-[#FDE68A]">
              <ShieldCheck className="h-8 w-8" />
            </div>
            <h3 className="text-lg font-bold text-white">অ্যাডমিন লগইন</h3>
            <p className="mx-auto max-w-md text-xs leading-relaxed text-slate-300">
              নিরাপত্তার জন্য অ্যাডমিন প্যানেলটি সার্ভার-সাইড Firebase Rules দ্বারা সুরক্ষিত। সকল ইউজারের তথ্য, রিকোয়েস্ট অনুমোদন এবং বিকাশ/নগদ/রকেট নম্বর পরিবর্তনের জন্য আপনার অ্যাডমিন Google অ্যাকাউন্ট (<strong className="text-[#22D3EE]">{ADMIN_EMAIL}</strong>) দিয়ে লগইন করুন।
            </p>
            <button
              type="button"
              onClick={() => void signInWithGoogle(true)}
              className="kotipoti-gold-btn mx-auto inline-flex min-h-[46px] items-center justify-center gap-2 rounded-full px-8 text-sm font-bold"
            >
              <ShieldCheck className="h-4 w-4" />
              অ্যাডমিন Google লগইন
            </button>
          </div>
        ) : (
          <>
            {/* Navigation Tabs */}
            <div className="no-scrollbar flex items-center gap-1 overflow-x-auto border-b border-white/10 bg-black/25 px-3 py-2">
              {[
                { id: 'overview', label: 'ওভারভিউ', icon: ShieldCheck },
                { id: 'banners', label: `ব্যানার (${banners.length})`, icon: ImagePlus },
                { id: 'chat', label: `লাইভ চ্যাট (${unreadChatCount})`, icon: MessageSquare },
                { id: 'matches', label: `ম্যাচ (${sportsMatches.length})`, icon: Trophy },
                { id: 'channels', label: 'বিকাশ/নগদ/বোনাস', icon: Settings },
                { id: 'requests', label: `রিকোয়েস্ট (${pendingReqs.length + pendingRefs.length})`, icon: Wallet },
                { id: 'users', label: `ইউজারস (${adminUsers.length})`, icon: Users },
                { id: 'gift', label: `গিফট কোড (${giftCodes.length})`, icon: Gift },
                { id: 'tournaments', label: `টুর্নামেন্ট (${ffTournaments.length})`, icon: Trophy },
                { id: 'feedback', label: `অভিযোগ (${feedbacks.filter((f) => f.status === 'pending').length})`, icon: MessageSquare },
                { id: 'winners', label: `বিজয়ী (${latestWinners.length})`, icon: Trophy },
                { id: 'winrate', label: `উইন রেট (${clampWinRate(draft.globalWinRate)}%)`, icon: SlidersHorizontal },
                { id: 'games', label: `গেম কন্ট্রোল (${ALL_GAMES.length})`, icon: Gamepad2 },
              ].map((t) => {
                const Icon = t.icon;
                const active = tab === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setTab(t.id as typeof tab)}
                    className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl px-3 py-2 text-xs font-bold transition-colors ${
                      active ? 'kotipoti-gold-btn' : 'text-slate-300 hover:bg-white/5 hover:text-white'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {t.label}
                  </button>
                );
              })}
            </div>

            {/* Panel Body */}
            <div className="no-scrollbar flex-1 space-y-4 overflow-y-auto p-4">
              {tab === 'overview' && (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <div className="kotipoti-glass rounded-2xl p-4">
                    <p className="text-[11px] text-slate-400">মোট ইউজার</p>
                    <p className="font-mono-num mt-1 text-2xl font-bold text-white">{adminUsers.length}</p>
                  </div>
                  <div className="kotipoti-glass rounded-2xl p-4">
                    <p className="text-[11px] text-slate-400">অপেক্ষমাণ রিকোয়েস্ট</p>
                    <p className="font-mono-num mt-1 text-2xl font-bold text-amber-300">
                      {pendingReqs.length + pendingRefs.length}
                    </p>
                  </div>
                  <div className="kotipoti-glass rounded-2xl p-4">
                    <p className="text-[11px] text-slate-400">নতুন চ্যাট মেসেজ</p>
                    <p className="font-mono-num mt-1 text-2xl font-bold text-[#22D3EE]">{unreadChatCount}</p>
                  </div>
                  <div className="kotipoti-glass rounded-2xl p-4">
                    <p className="text-[11px] text-slate-400">চালু গেম</p>
                    <p className="font-mono-num mt-1 text-2xl font-bold text-emerald-300">
                      {Math.max(0, ALL_GAMES.length - appSettings.disabledGames.length)}
                    </p>
                  </div>
                  <div className="kotipoti-glass col-span-2 rounded-2xl p-4 sm:col-span-4">
                    <p className="text-[11px] text-slate-400">মোট ভার্চুয়াল ব্যালেন্স (সকল ইউজার)</p>
                    <p className="font-mono-num mt-1 text-xl font-bold text-[#FDE68A]">
                      {formatBdt(totalBalance, false)}
                    </p>
                  </div>
                </div>
              )}

              {tab === 'banners' && (
                <div className="space-y-4">
                  {/* Add / Edit Banner Form */}
                  <div className="kotipoti-glass space-y-3 rounded-2xl border-[#F59E0B]/30 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="inline-flex items-center gap-1.5 text-xs font-bold text-[#FDE68A]">
                        <ImagePlus className="h-4 w-4" />
                        {bnEditId ? 'ব্যানার সম্পাদনা করুন' : 'নতুন হোম ব্যানার যোগ করুন'}
                      </p>
                      <button
                        type="button"
                        onClick={() => void adminSeedDefaultBanners()}
                        className="rounded-full border border-[#22D3EE]/40 bg-[#22D3EE]/10 px-2.5 py-1 text-[10px] font-bold text-[#22D3EE]"
                      >
                        ৫টি ডিফল্ট ব্যানার লোড করুন
                      </button>
                    </div>

                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      <input
                        type="text"
                        value={bnTitle}
                        onChange={(e) => setBnTitle(e.target.value)}
                        placeholder="ব্যানারের শিরোনাম"
                        className="rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-xs text-white focus:border-[#F59E0B] focus:outline-none"
                      />
                      <input
                        type="text"
                        value={bnUrl}
                        onChange={(e) => setBnUrl(e.target.value)}
                        placeholder="ছবির লিংক (/assets/... বা https://...)"
                        className="rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-xs text-white focus:border-[#F59E0B] focus:outline-none"
                      />
                      <select
                        value={bnAction}
                        onChange={(e) => setBnAction(e.target.value as BannerActionType)}
                        className="rounded-xl border border-white/15 bg-[#120F28] px-3 py-2 text-xs text-white"
                      >
                        <option value="deposit">ডিপোজিট পেজ খুলুন</option>
                        <option value="promotions">ইভেন্ট/প্রমোশন পেজ</option>
                        <option value="rewards">রেফারেল/আমন্ত্রণ পেজ</option>
                        <option value="games">গেমস খুলুন</option>
                        <option value="sports">স্পোর্টস হাব</option>
                      </select>
                      <div className="flex items-center gap-2">
                        <input
                          type="number"
                          min={0}
                          max={1000}
                          value={bnOrder}
                          onChange={(e) => setBnOrder(e.target.value)}
                          placeholder="ক্রম (Order)"
                          className="font-mono-num w-24 rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-xs text-white"
                        />
                        <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs text-slate-200">
                          <input
                            type="checkbox"
                            checked={bnActive}
                            onChange={(e) => setBnActive(e.target.checked)}
                            className="h-4 w-4 accent-[#F59E0B]"
                          />
                          সক্রিয়
                        </label>
                      </div>
                    </div>

                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          if (!bnTitle.trim() || !bnUrl.trim()) return;
                          const item: CloudBanner = {
                            id: bnEditId || `bn_${Date.now()}`,
                            title: bnTitle.trim(),
                            imageUrl: bnUrl.trim(),
                            action: bnAction,
                            sortOrder: Math.max(0, Number(bnOrder) || 0),
                            active: bnActive,
                          };
                          void adminSaveBanner(item);
                          setBnEditId(null);
                          setBnTitle('');
                          setBnUrl('');
                          setBnOrder(String(banners.length + 1));
                          setBnActive(true);
                        }}
                        className="kotipoti-gold-btn inline-flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-full text-xs font-bold"
                      >
                        <Save className="h-3.5 w-3.5" />
                        {bnEditId ? 'ব্যানার আপডেট করুন' : 'ব্যানার যোগ করুন'}
                      </button>
                      {bnEditId && (
                        <button
                          type="button"
                          onClick={() => {
                            setBnEditId(null);
                            setBnTitle('');
                            setBnUrl('');
                            setBnActive(true);
                          }}
                          className="rounded-full border border-white/20 px-4 text-xs text-slate-200"
                        >
                          বাতিল
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Existing Banners List */}
                  <div className="space-y-2.5">
                    {banners.map((b) => (
                      <div
                        key={b.id}
                        className="kotipoti-glass flex flex-col gap-2.5 rounded-2xl p-3 sm:flex-row sm:items-center"
                      >
                        <img
                          src={b.imageUrl}
                          alt={b.title}
                          className="aspect-[3/1] w-full rounded-xl border border-white/10 object-cover sm:w-36"
                        />
                        <div className="min-w-0 flex-1 space-y-0.5 text-xs">
                          <p className="truncate font-bold text-white">{b.title}</p>
                          <p className="text-[10px] text-slate-400">
                            অ্যাকশন: {b.action} · ক্রম: {b.sortOrder} ·{' '}
                            <span className={b.active ? 'text-emerald-300' : 'text-rose-300'}>
                              {b.active ? 'চালু' : 'বন্ধ'}
                            </span>
                          </p>
                        </div>
                        <div className="flex shrink-0 items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => void adminSaveBanner({ ...b, active: !b.active })}
                            className="rounded-lg border border-white/15 bg-white/5 px-2.5 py-1.5 text-[10px] font-bold text-slate-200"
                          >
                            {b.active ? 'বন্ধ' : 'চালু'}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setBnEditId(b.id);
                              setBnTitle(b.title);
                              setBnUrl(b.imageUrl);
                              setBnAction(b.action);
                              setBnOrder(String(b.sortOrder));
                              setBnActive(b.active);
                            }}
                            className="rounded-lg bg-[#6D28D9] px-2.5 py-1.5 text-[10px] font-bold text-white"
                          >
                            এডিট
                          </button>
                          <button
                            type="button"
                            onClick={() => void adminDeleteBanner(b.id)}
                            aria-label="ব্যানার মুছুন"
                            className="rounded-lg bg-rose-500/20 p-1.5 text-rose-300"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {tab === 'chat' && (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-[220px_1fr]">
                  {/* Thread List */}
                  <div className="kotipoti-glass max-h-[420px] space-y-1.5 overflow-y-auto rounded-2xl p-2">
                    <p className="px-2 py-1 text-[11px] font-bold text-[#FDE68A]">
                      সক্রিয় চ্যাট ({chatThreads.length})
                    </p>
                    {chatThreads.length === 0 ? (
                      <p className="px-2 py-6 text-center text-[11px] text-slate-400">
                        এখনো কোনো ইউজার মেসেজ করেনি।
                      </p>
                    ) : (
                      chatThreads.map((th) => {
                        const selected = th.userId === activeThreadId;
                        return (
                          <button
                            key={th.userId}
                            type="button"
                            onClick={() => setActiveThreadId(th.userId)}
                            className={`w-full rounded-xl border p-2.5 text-left transition-colors ${
                              selected
                                ? 'border-[#F59E0B]/70 bg-[#241842]'
                                : 'border-white/5 bg-black/25 hover:bg-white/5'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-1">
                              <p className="truncate text-xs font-bold text-white">{th.userName}</p>
                              {th.unreadAdmin > 0 && (
                                <span className="rounded-full bg-[#22D3EE] px-1.5 py-0.5 text-[9px] font-extrabold text-[#090B16]">
                                  {th.unreadAdmin}
                                </span>
                              )}
                            </div>
                            {th.userPhone && (
                              <p className="font-mono-num text-[10px] text-slate-400">{th.userPhone}</p>
                            )}
                            <p className="mt-0.5 truncate text-[10px] text-slate-300">{th.lastMessage}</p>
                          </button>
                        );
                      })
                    )}
                  </div>

                  {/* Active Chat Conversation */}
                  <div className="kotipoti-glass flex h-[420px] flex-col overflow-hidden rounded-2xl">
                    <div className="border-b border-white/10 bg-black/30 px-3.5 py-2.5">
                      <p className="text-xs font-bold text-white">
                        {activeThread ? activeThread.userName : 'একটি চ্যাট নির্বাচন করুন'}
                      </p>
                      {activeThread?.userPhone && (
                        <p className="font-mono-num text-[10px] text-[#22D3EE]">{activeThread.userPhone}</p>
                      )}
                    </div>

                    <div className="no-scrollbar flex-1 space-y-2 overflow-y-auto p-3">
                      {!activeThreadId ? (
                        <p className="py-12 text-center text-xs text-slate-400">
                          বাম পাশ থেকে কোনো ইউজার বেছে নিন এবং লাইভ রিপ্লাই দিন।
                        </p>
                      ) : chatMessages.length === 0 ? (
                        <p className="py-12 text-center text-xs text-slate-400">কোনো মেসেজ নেই।</p>
                      ) : (
                        chatMessages.map((m) => {
                          const fromAdmin = m.senderRole === 'admin';
                          return (
                            <div
                              key={m.id}
                              className={`flex flex-col ${fromAdmin ? 'items-end' : 'items-start'}`}
                            >
                              <div
                                className={`max-w-[82%] rounded-2xl px-3 py-2 text-xs leading-relaxed ${
                                  fromAdmin
                                    ? 'bg-gradient-to-br from-[#F59E0B] to-[#D97706] font-semibold text-[#090B16]'
                                    : 'border border-white/10 bg-white/10 text-white'
                                }`}
                              >
                                {m.text}
                              </div>
                              <span className="mt-0.5 text-[9px] text-slate-400">
                                {fromAdmin ? 'আপনি (অ্যাডমিন)' : m.senderName}
                              </span>
                            </div>
                          );
                        })
                      )}
                      <div ref={chatEndRef} />
                    </div>

                    {activeThreadId && (
                      <form
                        onSubmit={(e) => void handleAdminSendReply(e)}
                        className="flex items-center gap-2 border-t border-white/10 bg-black/30 p-2.5"
                      >
                        <input
                          type="text"
                          value={chatDraft}
                          onChange={(e) => setChatDraft(e.target.value)}
                          placeholder="ইউজারকে উত্তর লিখুন..."
                          className="h-9 flex-1 rounded-xl border border-white/15 bg-black/40 px-3 text-xs text-white placeholder:text-slate-400 focus:border-[#F59E0B] focus:outline-none"
                        />
                        <button
                          type="submit"
                          disabled={chatSending || !chatDraft.trim()}
                          aria-label="পাঠান"
                          className="kotipoti-gold-btn flex h-9 w-9 shrink-0 items-center justify-center rounded-xl disabled:opacity-50"
                        >
                          <Send className="h-4 w-4" />
                        </button>
                      </form>
                    )}
                  </div>
                </div>
              )}

              {tab === 'matches' && (
                <div className="space-y-4">
                  {/* Add New Match Form */}
                  <div className="kotipoti-glass space-y-3 rounded-2xl border-[#F59E0B]/30 p-4">
                    <div className="flex items-center gap-2 text-xs font-bold text-[#FDE68A]">
                      <Plus className="h-4 w-4" />
                      নতুন ক্রিকেট / ফুটবল ম্যাচ ও মাল্টিপ্লায়ার যোগ করুন
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      {(
                        [
                          { id: 'cricket', label: 'ক্রিকেট', draw: '0' },
                          { id: 'football', label: 'ফুটবল', draw: '3.20' },
                          { id: 'basketball', label: 'বাস্কেটবল', draw: '0' },
                          { id: 'table-tennis', label: 'টেবিল টেনিস', draw: '0' },
                          { id: 'ice-hockey', label: 'আইস হকি', draw: '3.80' },
                        ] as { id: SportsType; label: string; draw: string }[]
                      ).map((sp) => (
                        <button
                          key={sp.id}
                          type="button"
                          onClick={() => {
                            setMSport(sp.id);
                            setMDrawOdd(sp.draw);
                          }}
                          className={`rounded-xl border px-3 py-1.5 text-xs font-bold ${
                            mSport === sp.id
                              ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200'
                              : 'border-white/10 bg-black/30 text-slate-300'
                          }`}
                        >
                          {sp.label}
                        </button>
                      ))}
                    </div>

                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      <input
                        type="text"
                        value={mLeague}
                        onChange={(e) => setMLeague(e.target.value)}
                        placeholder="লিগ / টুর্নামেন্ট (যেমন: BPL / EPL)"
                        className="rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-xs text-white focus:border-[#F59E0B] focus:outline-none"
                      />
                      <input
                        type="text"
                        value={mKickoff}
                        onChange={(e) => setMKickoff(e.target.value)}
                        placeholder="সময় (যেমন: আজ রাত ৮:০০)"
                        className="rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-xs text-white focus:border-[#F59E0B] focus:outline-none"
                      />
                      <input
                        type="text"
                        value={mHome}
                        onChange={(e) => setMHome(e.target.value)}
                        placeholder="হোম দল (Team 1)"
                        className="rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-xs text-white focus:border-[#F59E0B] focus:outline-none"
                      />
                      <input
                        type="text"
                        value={mAway}
                        onChange={(e) => setMAway(e.target.value)}
                        placeholder="অ্যাওয়ে দল (Team 2)"
                        className="rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-xs text-white focus:border-[#F59E0B] focus:outline-none"
                      />
                      <input
                        type="text"
                        value={mLiveScore}
                        onChange={(e) => setMLiveScore(e.target.value)}
                        placeholder="লাইভ স্কোর (যেমন: 145/3 · 15.2 ওভার)"
                        className="rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-xs text-amber-200 focus:border-[#F59E0B] focus:outline-none"
                      />
                      <input
                        type="text"
                        value={mNote}
                        onChange={(e) => setMNote(e.target.value)}
                        placeholder="নোট / আপডেট (ঐচ্ছিক)"
                        className="rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-xs text-white focus:border-[#F59E0B] focus:outline-none"
                      />
                    </div>

                    {/* Quick Preset Markets */}
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setMPresetMarkets(buildCricketPresetMarkets(mHome, mAway))}
                        className="rounded-full border border-emerald-400/40 bg-emerald-500/15 px-3 py-1 text-[10px] font-bold text-emerald-200"
                      >
                        + ক্রিকেট ৬টি মার্কেট
                      </button>
                      <button
                        type="button"
                        onClick={() => setMPresetMarkets(buildFootballPresetMarkets(mHome, mAway))}
                        className="rounded-full border border-sky-400/40 bg-sky-500/15 px-3 py-1 text-[10px] font-bold text-sky-200"
                      >
                        + ফুটবল ৫টি মার্কেট
                      </button>
                      {mPresetMarkets.length > 0 && (
                        <button
                          type="button"
                          onClick={() => setMPresetMarkets([])}
                          className="rounded-full bg-rose-500/20 px-2.5 py-1 text-[10px] font-bold text-rose-200"
                        >
                          {mPresetMarkets.length}টি মার্কেট যুক্ত (মুছুন)
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-3 gap-2">
                      <div className="space-y-1">
                        <label className="text-[10px] text-slate-300">হোম গুণ (x)</label>
                        <input
                          type="number"
                          step="0.05"
                          min="1.01"
                          max="50"
                          value={mHomeOdd}
                          onChange={(e) => setMHomeOdd(e.target.value)}
                          className="font-mono-num w-full rounded-xl border border-white/15 bg-black/40 px-2.5 py-2 text-xs text-amber-200"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[10px] text-slate-300">ড্র গুণ (0=নেই)</label>
                        <input
                          type="number"
                          step="0.05"
                          min="0"
                          max="50"
                          value={mDrawOdd}
                          onChange={(e) => setMDrawOdd(e.target.value)}
                          className="font-mono-num w-full rounded-xl border border-white/15 bg-black/40 px-2.5 py-2 text-xs text-slate-200"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[10px] text-slate-300">অ্যাওয়ে গুণ (x)</label>
                        <input
                          type="number"
                          step="0.05"
                          min="1.01"
                          max="50"
                          value={mAwayOdd}
                          onChange={(e) => setMAwayOdd(e.target.value)}
                          className="font-mono-num w-full rounded-xl border border-white/15 bg-black/40 px-2.5 py-2 text-xs text-cyan-200"
                        />
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        if (!mHome.trim() || !mAway.trim()) return;
                        void adminCreateMatch({
                          sport: mSport,
                          league: mLeague.trim() || (mSport === 'cricket' ? 'Cricket' : 'Football'),
                          homeTeam: mHome.trim(),
                          awayTeam: mAway.trim(),
                          kickoffText: mKickoff.trim() || 'শীঘ্রই শুরু',
                          liveScore: mLiveScore.trim(),
                          note: mNote.trim(),
                          marketsJson: mPresetMarkets.length > 0 ? stringifyCustomMarkets(mPresetMarkets) : '',
                          homeMultiplier: Math.max(1.01, Number(mHomeOdd) || 1.85),
                          drawMultiplier: Math.max(0, Number(mDrawOdd) || 0),
                          awayMultiplier: Math.max(1.01, Number(mAwayOdd) || 2.05),
                        });
                        setMHome('');
                        setMAway('');
                        setMLeague('');
                        setMKickoff('');
                        setMLiveScore('');
                        setMNote('');
                        setMPresetMarkets([]);
                      }}
                      className="kotipoti-gold-btn inline-flex min-h-[42px] w-full items-center justify-center gap-1.5 rounded-full text-xs font-bold"
                    >
                      <Plus className="h-4 w-4" />
                      নতুন ম্যাচ প্রকাশ করুন
                    </button>

                    <div className="flex items-center justify-between gap-2 rounded-xl border border-cyan-400/30 bg-cyan-500/10 px-3 py-2 text-[11px]">
                      <span className="text-cyan-100">
                        লাইভ API অটো ম্যাচ:{' '}
                        <strong>
                          {sportsMatches.filter((x) => x.id.startsWith('auto_')).length}টি
                        </strong>{' '}
                        (প্রতি ৫ মিনিটে অটো আপডেট)
                      </span>
                      <button
                        type="button"
                        disabled={autoSportsLoading}
                        onClick={() => void refreshAutoSports(true)}
                        className="inline-flex items-center gap-1 rounded-full bg-cyan-500 px-3 py-1 text-[10px] font-bold text-slate-950 disabled:opacity-60"
                      >
                        <RefreshCw className={`h-3 w-3 ${autoSportsLoading ? 'animate-spin' : ''}`} />
                        {autoSportsLoading ? 'আপডেট হচ্ছে...' : 'API রিফ্রেশ'}
                      </button>
                    </div>
                  </div>

                  {/* Existing Matches List */}
                  <div className="space-y-2.5">
                    {sportsMatches.length === 0 ? (
                      <p className="py-6 text-center text-xs text-slate-400">
                        এখনো কোনো ম্যাচ যোগ করা হয়নি। উপর থেকে নতুন ম্যাচ, স্কোর ও মার্কেট যুক্ত করুন।
                      </p>
                    ) : (
                      sportsMatches.map((m: CloudSportsMatch) => {
                        const edit = oddEdits[m.id] ?? {
                          h: String(m.homeMultiplier),
                          d: String(m.drawMultiplier),
                          a: String(m.awayMultiplier),
                          score: m.liveScore ?? '',
                          note: m.note ?? '',
                          kickoff: m.kickoffText ?? '',
                        };
                        const parsedMarkets = parseCustomMarketsJson(m.marketsJson);
                        const isEditingMarkets = mkEditorId === m.id;
                        return (
                          <div key={m.id} className="kotipoti-glass space-y-2.5 rounded-2xl p-3.5 text-xs">
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <p className="font-bold text-white">
                                  {m.homeTeam} vs {m.awayTeam}
                                </p>
                                <p className="text-[10px] text-slate-400">
                                  {m.sport === 'cricket'
                                    ? 'ক্রিকেট'
                                    : m.sport === 'football'
                                      ? 'ফুটবল'
                                      : m.sport === 'basketball'
                                        ? 'বাস্কেটবল'
                                        : m.sport === 'ice-hockey'
                                          ? 'আইস হকি'
                                          : 'টেবিল টেনিস'}{' '}
                                  · {m.league} · {m.kickoffText} ·{' '}
                                  <span className="font-bold text-[#22D3EE]">{m.status.toUpperCase()}</span>
                                  {m.winner ? ` (${m.winner})` : ''} · {parsedMarkets.length} মার্কেট
                                </p>
                              </div>
                              {m.id.startsWith('auto_') ? (
                                <span className="rounded-lg border border-cyan-400/40 bg-cyan-500/15 px-2 py-1 text-[10px] font-bold text-cyan-200">
                                  API অটো
                                </span>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => void adminDeleteMatch(m.id)}
                                  aria-label="ম্যাচ মুছুন"
                                  className="rounded-lg bg-rose-500/15 p-1.5 text-rose-300 hover:bg-rose-500/25"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              )}
                            </div>

                            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                              <input
                                type="text"
                                value={edit.kickoff}
                                onChange={(e) =>
                                  setOddEdits((prev) => ({ ...prev, [m.id]: { ...edit, kickoff: e.target.value } }))
                                }
                                placeholder="সময় / স্ট্যাটাস"
                                className="rounded-lg border border-white/15 bg-black/40 px-2 py-1.5 text-[11px] text-white"
                              />
                              <input
                                type="text"
                                value={edit.score}
                                onChange={(e) =>
                                  setOddEdits((prev) => ({ ...prev, [m.id]: { ...edit, score: e.target.value } }))
                                }
                                placeholder="লাইভ স্কোর"
                                className="rounded-lg border border-white/15 bg-black/40 px-2 py-1.5 text-[11px] text-amber-200"
                              />
                              <input
                                type="text"
                                value={edit.note}
                                onChange={(e) =>
                                  setOddEdits((prev) => ({ ...prev, [m.id]: { ...edit, note: e.target.value } }))
                                }
                                placeholder="নোট"
                                className="rounded-lg border border-white/15 bg-black/40 px-2 py-1.5 text-[11px] text-slate-200"
                              />
                            </div>

                            <div className="grid grid-cols-3 gap-2">
                              <input
                                type="number"
                                step="0.05"
                                value={edit.h}
                                onChange={(e) =>
                                  setOddEdits((prev) => ({ ...prev, [m.id]: { ...edit, h: e.target.value } }))
                                }
                                className="font-mono-num rounded-lg border border-white/15 bg-black/40 px-2 py-1.5 text-[11px] text-amber-200"
                                aria-label="হোম মাল্টিপ্লায়ার"
                              />
                              <input
                                type="number"
                                step="0.05"
                                value={edit.d}
                                onChange={(e) =>
                                  setOddEdits((prev) => ({ ...prev, [m.id]: { ...edit, d: e.target.value } }))
                                }
                                className="font-mono-num rounded-lg border border-white/15 bg-black/40 px-2 py-1.5 text-[11px] text-slate-200"
                                aria-label="ড্র মাল্টিপ্লায়ার"
                              />
                              <input
                                type="number"
                                step="0.05"
                                value={edit.a}
                                onChange={(e) =>
                                  setOddEdits((prev) => ({ ...prev, [m.id]: { ...edit, a: e.target.value } }))
                                }
                                className="font-mono-num rounded-lg border border-white/15 bg-black/40 px-2 py-1.5 text-[11px] text-cyan-200"
                                aria-label="অ্যাওয়ে মাল্টিপ্লায়ার"
                              />
                            </div>

                            <div className="flex flex-wrap items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() =>
                                  void adminUpdateMatch(m, {
                                    kickoffText: edit.kickoff,
                                    liveScore: edit.score,
                                    note: edit.note,
                                    homeMultiplier: Math.max(1.01, Number(edit.h) || m.homeMultiplier),
                                    drawMultiplier: Math.max(0, Number(edit.d) || 0),
                                    awayMultiplier: Math.max(1.01, Number(edit.a) || m.awayMultiplier),
                                  })
                                }
                                className="inline-flex items-center gap-1 rounded-full bg-[#6D28D9] px-3 py-1 text-[10px] font-bold text-white"
                              >
                                <Save className="h-3 w-3" /> স্কোর ও গুণ সেভ
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  if (isEditingMarkets) {
                                    setMkEditorId(null);
                                  } else {
                                    setMkEditorId(m.id);
                                    setMkDrafts(parsedMarkets);
                                  }
                                }}
                                className="rounded-full border border-amber-400/40 bg-amber-500/15 px-2.5 py-1 text-[10px] font-bold text-amber-200"
                              >
                                {isEditingMarkets ? 'মার্কেট বন্ধ' : `মার্কেট এডিট (${parsedMarkets.length})`}
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  void adminUpdateMatch(m, {
                                    status: m.status === 'open' ? 'closed' : 'open',
                                  })
                                }
                                className="rounded-full border border-white/15 px-2.5 py-1 text-[10px] font-semibold text-slate-200"
                              >
                                {m.status === 'open' ? 'বন্ধ করুন' : 'চালু করুন'}
                              </button>
                              <button
                                type="button"
                                onClick={() => void adminSettleMatch(m, 'home')}
                                className="rounded-full bg-emerald-500/20 px-2.5 py-1 text-[10px] font-bold text-emerald-200"
                              >
                                জয়: {m.homeTeam.slice(0, 8)}
                              </button>
                              {m.drawMultiplier > 0 && (
                                <button
                                  type="button"
                                  onClick={() => void adminSettleMatch(m, 'draw')}
                                  className="rounded-full bg-slate-500/25 px-2.5 py-1 text-[10px] font-bold text-slate-200"
                                >
                                  ড্র
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => void adminSettleMatch(m, 'away')}
                                className="rounded-full bg-sky-500/20 px-2.5 py-1 text-[10px] font-bold text-sky-200"
                              >
                                জয়: {m.awayTeam.slice(0, 8)}
                              </button>
                            </div>

                            {/* Custom Markets Editor */}
                            {isEditingMarkets && (
                              <div className="space-y-2.5 rounded-xl border border-amber-400/25 bg-black/45 p-3">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setMkDrafts((prev) => [
                                        ...prev,
                                        {
                                          id: `mk_${Date.now()}`,
                                          title: 'নতুন মার্কেট (ওভার / রান / গোল)',
                                          options: [
                                            { id: 'op1', label: 'হ্যাঁ / ওভার', odds: 1.85 },
                                            { id: 'op2', label: 'না / আন্ডার', odds: 1.95 },
                                          ],
                                        },
                                      ])
                                    }
                                    className="rounded-full bg-emerald-500/20 px-2.5 py-1 text-[10px] font-bold text-emerald-200"
                                  >
                                    + কাস্টম মার্কেট
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setMkDrafts(buildCricketPresetMarkets(m.homeTeam, m.awayTeam))}
                                    className="rounded-full bg-white/10 px-2.5 py-1 text-[10px] font-semibold text-amber-200"
                                  >
                                    ক্রিকেট প্রিসেট (৬)
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setMkDrafts(buildFootballPresetMarkets(m.homeTeam, m.awayTeam))}
                                    className="rounded-full bg-white/10 px-2.5 py-1 text-[10px] font-semibold text-sky-200"
                                  >
                                    ফুটবল প্রিসেট (৫)
                                  </button>
                                </div>

                                {mkDrafts.map((mk, mi) => (
                                  <div key={mk.id} className="space-y-1.5 rounded-lg border border-white/10 bg-black/40 p-2">
                                    <div className="flex items-center gap-1.5">
                                      <input
                                        type="text"
                                        value={mk.title}
                                        onChange={(e) =>
                                          setMkDrafts((prev) =>
                                            prev.map((x, idx) => (idx === mi ? { ...x, title: e.target.value } : x)),
                                          )
                                        }
                                        className="flex-1 rounded bg-white/10 px-2 py-1 text-[11px] font-bold text-white"
                                      />
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setMkDrafts((prev) =>
                                            prev.map((x, idx) => (idx === mi ? { ...x, locked: !x.locked } : x)),
                                          )
                                        }
                                        className={`rounded px-2 py-1 text-[9px] font-bold ${
                                          mk.locked ? 'bg-amber-500 text-black' : 'bg-white/10 text-slate-200'
                                        }`}
                                      >
                                        {mk.locked ? 'আনলক' : 'লক'}
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => setMkDrafts((prev) => prev.filter((_, idx) => idx !== mi))}
                                        className="rounded bg-rose-500/20 p-1 text-rose-300"
                                        aria-label="মার্কেট মুছুন"
                                      >
                                        <Trash2 className="h-3 w-3" />
                                      </button>
                                    </div>

                                    <div className="space-y-1">
                                      {mk.options.map((op, oi) => (
                                        <div key={op.id} className="flex items-center gap-1">
                                          <input
                                            type="text"
                                            value={op.label}
                                            onChange={(e) =>
                                              setMkDrafts((prev) =>
                                                prev.map((x, idx) =>
                                                  idx === mi
                                                    ? {
                                                        ...x,
                                                        options: x.options.map((o, oIdx) =>
                                                          oIdx === oi ? { ...o, label: e.target.value } : o,
                                                        ),
                                                      }
                                                    : x,
                                                ),
                                              )
                                            }
                                            className="flex-1 rounded bg-white/5 px-2 py-1 text-[10px] text-white"
                                          />
                                          <input
                                            type="number"
                                            step="0.05"
                                            value={op.odds}
                                            onChange={(e) =>
                                              setMkDrafts((prev) =>
                                                prev.map((x, idx) =>
                                                  idx === mi
                                                    ? {
                                                        ...x,
                                                        options: x.options.map((o, oIdx) =>
                                                          oIdx === oi ? { ...o, odds: Number(e.target.value) || 1.5 } : o,
                                                        ),
                                                      }
                                                    : x,
                                                ),
                                              )
                                            }
                                            className="font-mono-num w-16 rounded bg-white/5 px-1.5 py-1 text-[10px] text-amber-200"
                                          />
                                          <button
                                            type="button"
                                            onClick={() =>
                                              setMkDrafts((prev) =>
                                                prev.map((x, idx) =>
                                                  idx === mi ? { ...x, winnerOptionId: op.id } : x,
                                                ),
                                              )
                                            }
                                            className={`rounded px-1.5 py-1 text-[9px] font-bold ${
                                              mk.winnerOptionId === op.id
                                                ? 'bg-emerald-500 text-white'
                                                : 'bg-white/10 text-slate-300'
                                            }`}
                                          >
                                            জয়
                                          </button>
                                        </div>
                                      ))}
                                    </div>
                                  </div>
                                ))}

                                <button
                                  type="button"
                                  onClick={() => {
                                    void adminUpdateMatch(m, {
                                      marketsJson: stringifyCustomMarkets(mkDrafts),
                                    });
                                    setMkEditorId(null);
                                  }}
                                  className="kotipoti-gold-btn inline-flex w-full items-center justify-center gap-1 rounded-full py-2 text-[11px] font-bold"
                                >
                                  <Save className="h-3.5 w-3.5" /> সব মার্কেট সংরক্ষণ করুন
                                </button>
                              </div>
                            )}
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              )}

              {tab === 'channels' && (
                <div className="space-y-3">
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {[
                      { key: 'bkashNumber', poolKey: 'bkashNumbersPool', typeKey: 'bkashType', label: 'bKash নম্বর' },
                      { key: 'nagadNumber', poolKey: 'nagadNumbersPool', typeKey: 'nagadType', label: 'Nagad নম্বর' },
                      { key: 'rocketNumber', poolKey: 'rocketNumbersPool', typeKey: 'rocketType', label: 'Rocket নম্বর' },
                      { key: 'upayNumber', poolKey: 'upayNumbersPool', typeKey: 'upayType', label: 'Upay নম্বর' },
                    ].map((f) => {
                      const poolVal = String((draft as unknown as Record<string, unknown>)[f.poolKey] ?? '');
                      const poolCount = parseWalletNumberPool(draft[f.key as 'bkashNumber'], poolVal).length;
                      return (
                        <div key={f.key} className="space-y-1.5 rounded-xl border border-white/10 bg-black/25 p-2.5">
                          <div className="flex items-center justify-between gap-2">
                            <label className="text-xs font-semibold text-slate-200">{f.label}</label>
                            <select
                              aria-label={`${f.label} ধরন`}
                              value={draft[f.typeKey as 'bkashType'] ?? 'personal'}
                              onChange={(e) =>
                                setDraft({
                                  ...draft,
                                  [f.typeKey]: e.target.value as 'personal' | 'payment' | 'agent',
                                })
                              }
                              className="rounded-lg border border-amber-400/35 bg-[#120F28] px-2 py-1 text-[10px] font-bold text-[#FDE68A] focus:outline-none"
                            >
                              <option value="personal">পার্সোনাল (Send Money)</option>
                              <option value="payment">পেমেন্ট (Payment)</option>
                              <option value="agent">এজেন্ট (Cash Out)</option>
                            </select>
                          </div>
                          <input
                            type="text"
                            value={draft[f.key as 'bkashNumber']}
                            onChange={(e) => setDraft({ ...draft, [f.key]: e.target.value })}
                            placeholder="প্রধান নম্বর"
                            className="font-mono-num w-full rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-sm text-white focus:border-[#F59E0B] focus:outline-none"
                          />
                          <div className="space-y-1 pt-1">
                            <div className="flex items-center justify-between text-[10px]">
                              <span className="text-slate-300">অতিরিক্ত নম্বর পুল (রোটেশন)</span>
                              <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 font-bold text-emerald-300">
                                {poolCount}টি সক্রিয়
                              </span>
                            </div>
                            <textarea
                              rows={3}
                              value={poolVal}
                              onChange={(e) =>
                                setDraft({
                                  ...draft,
                                  [f.poolKey]: e.target.value,
                                })
                              }
                              placeholder={'প্রতি লাইনে ১টি করে ৩–৪টি নম্বর লিখুন\n01700-111111\n01700-222222\n01700-333333'}
                              className="font-mono-num w-full rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:border-[#F59E0B] focus:outline-none"
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                    <div className="space-y-1">
                      <label className="text-[11px] text-slate-300">মিনিমাম জমা</label>
                      <input
                        type="number"
                        value={draft.minDeposit}
                        onChange={(e) => setDraft({ ...draft, minDeposit: Number(e.target.value) })}
                        className="font-mono-num w-full rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-xs text-white"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[11px] text-slate-300">ম্যাক্সিমাম জমা</label>
                      <input
                        type="number"
                        value={draft.maxDeposit}
                        onChange={(e) => setDraft({ ...draft, maxDeposit: Number(e.target.value) })}
                        className="font-mono-num w-full rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-xs text-white"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[11px] text-slate-300">মিনিমাম উত্তোলন</label>
                      <input
                        type="number"
                        value={draft.minWithdraw}
                        onChange={(e) => setDraft({ ...draft, minWithdraw: Number(e.target.value) })}
                        className="font-mono-num w-full rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-xs text-white"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[11px] font-semibold text-[#FDE68A]">রেফারেল বোনাস (৳)</label>
                      <input
                        type="number"
                        min={0}
                        max={100000}
                        value={draft.referralBonus ?? 0}
                        onChange={(e) => setDraft({ ...draft, referralBonus: Math.max(0, Number(e.target.value) || 0) })}
                        className="font-mono-num w-full rounded-xl border border-[#F59E0B]/40 bg-black/40 px-3 py-2 text-xs text-[#FDE68A]"
                      />
                    </div>
                  </div>

                  {/* First Deposit Bonus % & Turnover Multiplier Controls */}
                  <div className="grid grid-cols-2 gap-2 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-3">
                    <div className="space-y-1">
                      <label className="text-[11px] font-bold text-emerald-200">
                        প্রথম ডিপোজিট বোনাস (%)
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={200}
                        value={draft.firstDepositBonusPercent ?? 68}
                        onChange={(e) =>
                          setDraft({
                            ...draft,
                            firstDepositBonusPercent: Math.max(0, Math.min(200, Number(e.target.value) || 0)),
                          })
                        }
                        className="font-mono-num w-full rounded-xl border border-emerald-400/40 bg-black/40 px-3 py-2 text-xs text-emerald-200"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[11px] font-bold text-amber-200">
                        বোনাস টার্নওভার গুণ (x)
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={50}
                        value={draft.turnoverMultiplier ?? 10}
                        onChange={(e) =>
                          setDraft({
                            ...draft,
                            turnoverMultiplier: Math.max(0, Math.min(50, Number(e.target.value) || 0)),
                          })
                        }
                        className="font-mono-num w-full rounded-xl border border-amber-400/40 bg-black/40 px-3 py-2 text-xs text-amber-200"
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-slate-200">হোম ঘোষণা (Announcement Banner)</label>
                    <input
                      type="text"
                      value={draft.announcement}
                      onChange={(e) => setDraft({ ...draft, announcement: e.target.value })}
                      className="w-full rounded-xl border border-white/15 bg-black/40 px-3 py-2.5 text-xs text-white focus:border-[#F59E0B] focus:outline-none"
                    />
                  </div>

                  <button
                    type="button"
                    onClick={() => void adminSaveSettings(draft)}
                    className="kotipoti-gold-btn inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full text-sm font-bold"
                  >
                    <Save className="h-4 w-4" />
                    সব সেটিংস সংরক্ষণ করুন
                  </button>
                </div>
              )}

              {tab === 'requests' && (
                <div className="space-y-4">
                  {/* Friend Referral Bonus Claims */}
                  <div className="space-y-2">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-[#FDE68A]">
                      <Gift className="h-4 w-4" />
                      রেফারেল বোনাস ক্লেইম ({adminReferralClaims.length})
                    </div>
                    {adminReferralClaims.length === 0 ? (
                      <p className="rounded-xl border border-white/10 bg-black/25 py-4 text-center text-[11px] text-slate-400">
                        কোনো রেফারেল বোনাস ক্লেইম নেই।
                      </p>
                    ) : (
                      adminReferralClaims.map((claim) => (
                        <div
                          key={claim.newUserId}
                          className="kotipoti-glass flex flex-col gap-2.5 rounded-2xl p-3.5 sm:flex-row sm:items-center sm:justify-between"
                        >
                          <div className="space-y-0.5 text-xs">
                            <p className="font-bold text-white">
                              নতুন সদস্য: {claim.newUserName}
                            </p>
                            <p className="font-mono-num text-[11px] text-[#22D3EE]">
                              রেফারেল কোড: {claim.referrerCode} · বোনাস: {formatBdt(claim.bonusAmount, false)}
                            </p>
                            <p className="text-[10px] text-slate-400">{claim.status.toUpperCase()}</p>
                          </div>
                          {claim.status === 'pending' && (
                            <div className="flex gap-2">
                              <button
                                type="button"
                                onClick={() => void adminReviewReferral(claim, 'approved')}
                                className="inline-flex items-center gap-1 rounded-full bg-emerald-500 px-3 py-1.5 text-xs font-bold text-[#090B16]"
                              >
                                <Check className="h-3.5 w-3.5" /> অনুমোদন
                              </button>
                              <button
                                type="button"
                                onClick={() => void adminReviewReferral(claim, 'rejected')}
                                className="rounded-full border border-rose-400/50 bg-rose-500/15 px-3 py-1.5 text-xs font-bold text-rose-200"
                              >
                                বাতিল
                              </button>
                            </div>
                          )}
                        </div>
                      ))
                    )}
                  </div>

                  {/* Deposit & Withdraw Requests */}
                  <div className="space-y-2.5">
                    <p className="text-xs font-bold text-white">
                      ডিপোজিট / উত্তোলন রিকোয়েস্ট ({adminRequests.length})
                    </p>
                    {adminRequests.length === 0 ? (
                      <p className="py-6 text-center text-xs text-slate-400">কোনো জমা বা উত্তোলন রিকোয়েস্ট নেই।</p>
                    ) : (
                      adminRequests.map((req) => (
                        <div key={req.id} className="kotipoti-glass flex flex-col gap-3 rounded-2xl p-3.5 sm:flex-row sm:items-center sm:justify-between">
                          <div className="space-y-0.5 text-xs">
                            <p className="font-bold text-white">
                              {req.ownerName} · {req.requestType === 'deposit' ? 'ডিপোজিট' : 'উত্তোলন'} ({req.method})
                            </p>
                            <p className="font-mono-num text-[#FDE68A]">
                              {formatBdt(req.amount)}
                              {req.wantsBonus && (req.bonusAmount ?? 0) > 0
                                ? ` + বোনাস ${formatBdt(req.bonusAmount ?? 0, false)} (টার্নওভার: ${formatBdt(req.turnoverAdded ?? 0, false)})`
                                : ''}
                            </p>
                            <p className="text-[10px] text-slate-400">
                              {req.trxId ? `TrxID: ${req.trxId}` : `নম্বর: ${req.accountNumber || 'N/A'}`} · {req.status.toUpperCase()}
                            </p>
                          </div>

                          {req.status === 'pending' && (
                            <div className="flex gap-2">
                              <button
                                type="button"
                                onClick={() => void adminReviewRequest(req, 'approved')}
                                className="inline-flex items-center gap-1 rounded-full bg-emerald-500 px-3.5 py-1.5 text-xs font-bold text-[#090B16]"
                              >
                                <Check className="h-3.5 w-3.5" /> অনুমোদন
                              </button>
                              <button
                                type="button"
                                onClick={() => void adminReviewRequest(req, 'rejected')}
                                className="rounded-full border border-rose-400/50 bg-rose-500/15 px-3.5 py-1.5 text-xs font-bold text-rose-200"
                              >
                                বাতিল
                              </button>
                            </div>
                          )}
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}

              {tab === 'users' && (
                <div className="space-y-3">
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="নাম, ইমেইল বা ফোন দিয়ে ইউজার খুঁজুন..."
                    className="w-full rounded-xl border border-white/15 bg-black/40 px-3.5 py-2.5 text-xs text-white focus:border-[#F59E0B] focus:outline-none"
                  />

                  <div className="space-y-2">
                    {filteredUsers.map((u) => (
                      <div key={u.uid} className="kotipoti-glass rounded-2xl p-3.5 text-xs">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="min-w-0">
                            <p className="font-bold text-white">{u.displayName} ({u.tier})</p>
                            <p className="truncate text-[10px] text-slate-400">
                              {u.email || u.phone || u.uid}
                            </p>
                          </div>
                          <div className="text-right">
                            <p className="font-mono-num text-sm font-bold text-[#FDE68A]">
                              {formatBdt(u.demoBalance)}
                            </p>
                            <p className="text-[10px] text-slate-400">
                              খেলা: {formatBdt(u.totalWagered, false)} · জয়: {formatBdt(u.totalWon, false)}
                            </p>
                          </div>
                        </div>

                        {(() => {
                          const ts = getTurnoverStatus(
                            Number(u.turnoverRequired ?? 0),
                            Number(u.turnoverCompleted ?? 0),
                          );
                          if (ts.required <= 0) return null;
                          return (
                            <div className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-400/25 bg-amber-500/10 px-2.5 py-1.5 text-[10px]">
                              <span className="text-amber-200">
                                টার্নওভার: {formatBdt(ts.completed, false)} / {formatBdt(ts.required, false)} ({ts.progressPct}%)
                              </span>
                              <button
                                type="button"
                                onClick={() => void adminResetUserTurnover(u.uid)}
                                className="inline-flex items-center gap-1 rounded-full bg-amber-400 px-2 py-0.5 font-bold text-[#090B16]"
                              >
                                <RotateCcw className="h-2.5 w-2.5" /> রিসেট
                              </button>
                            </div>
                          );
                        })()}

                        {adjustUid === u.uid ? (
                          <div className="mt-2.5 flex gap-2">
                            <input
                              type="number"
                              value={adjustAmount}
                              onChange={(e) => setAdjustAmount(e.target.value)}
                              placeholder="নতুন ব্যালেন্স (৳)"
                              className="font-mono-num flex-1 rounded-lg border border-white/15 bg-black/40 px-2.5 py-1.5 text-xs text-white"
                            />
                            <button
                              type="button"
                              onClick={() => {
                                void adminAdjustBalance(u.uid, Number(adjustAmount) || 0, 'অ্যাডমিন ম্যানুয়াল আপডেট');
                                setAdjustUid(null);
                              }}
                              className="rounded-lg bg-emerald-500 px-3 py-1.5 text-[11px] font-bold text-[#090B16]"
                            >
                              সেভ
                            </button>
                            <button
                              type="button"
                              onClick={() => setAdjustUid(null)}
                              className="rounded-lg border border-white/15 px-2.5 py-1.5 text-[11px] text-slate-300"
                            >
                              বাতিল
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              setAdjustUid(u.uid);
                              setAdjustAmount(String(u.demoBalance));
                            }}
                            className="mt-2 text-[11px] font-semibold text-[#22D3EE] hover:underline"
                          >
                            ব্যালেন্স পরিবর্তন করুন
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {tab === 'gift' && (
                <div className="space-y-4">
                  <div className="kotipoti-glass space-y-3 rounded-2xl border-[#F59E0B]/35 p-4">
                    <p className="text-xs font-bold text-[#FDE68A]">নতুন গিফট কোড তৈরি করুন</p>
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <input
                        type="text"
                        value={gcCode}
                        onChange={(e) => setGcCode(e.target.value.toUpperCase())}
                        placeholder="কোড (যেমন: VIP500)"
                        className="font-mono-num rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-white outline-none"
                      />
                      <input
                        type="number"
                        value={gcAmount}
                        onChange={(e) => setGcAmount(e.target.value)}
                        placeholder="বোনাস (৳)"
                        className="font-mono-num rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-white outline-none"
                      />
                      <input
                        type="number"
                        value={gcMax}
                        onChange={(e) => setGcMax(e.target.value)}
                        placeholder="সর্বোচ্চ ক্লেইম সংখ্যা"
                        className="font-mono-num rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-white outline-none"
                      />
                      <input
                        type="text"
                        value={gcNote}
                        onChange={(e) => setGcNote(e.target.value)}
                        placeholder="নোট (ঐচ্ছিক)"
                        className="rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-white outline-none"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        void adminSaveGiftCode({
                          code: gcCode,
                          amount: Number(gcAmount) || 50,
                          maxClaims: Number(gcMax) || 10,
                          active: true,
                          note: gcNote || undefined,
                        });
                        setGcCode('');
                        setGcNote('');
                      }}
                      className="kotipoti-gold-btn inline-flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-full text-xs font-bold"
                    >
                      <Plus className="h-4 w-4" /> গিফট কোড যুক্ত করুন
                    </button>
                  </div>

                  <div className="space-y-2">
                    {giftCodes.length === 0 ? (
                      <p className="py-6 text-center text-xs text-slate-400">এখনো কোনো গিফট কোড তৈরি হয়নি।</p>
                    ) : (
                      giftCodes.map((g) => (
                        <div
                          key={g.id}
                          className="kotipoti-glass flex items-center justify-between gap-2 rounded-2xl p-3 text-xs"
                        >
                          <div>
                            <p className="font-mono-num font-black text-[#FDE047]">
                              {g.code} · {formatBdt(g.amount, false)}
                            </p>
                            <p className="text-[10px] text-slate-300">
                              ব্যবহৃত: {g.usedCount}/{g.maxClaims} · {g.active ? 'চালু' : 'বন্ধ'}
                            </p>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() =>
                                void adminSaveGiftCode({
                                  code: g.code,
                                  amount: g.amount,
                                  maxClaims: g.maxClaims,
                                  active: !g.active,
                                  note: g.note,
                                })
                              }
                              className="rounded-lg border border-white/15 bg-white/10 px-2.5 py-1.5 text-[10px] font-bold text-white"
                            >
                              {g.active ? 'বন্ধ করুন' : 'চালু করুন'}
                            </button>
                            <button
                              type="button"
                              onClick={() => void adminDeleteGiftCode(g.id)}
                              className="flex h-8 w-8 items-center justify-center rounded-lg bg-rose-500/20 text-rose-300"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}

              {tab === 'tournaments' && (
                <div className="space-y-4">
                  <div className="kotipoti-glass space-y-3 rounded-2xl border-emerald-400/35 p-4">
                    <p className="text-xs font-bold text-emerald-300">
                      {ffId ? 'টুর্নামেন্ট সম্পাদনা (Room ID / Pass)' : 'নতুন ফ্রি ফায়ার টুর্নামেন্ট যোগ করুন'}
                    </p>
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <input
                        type="text"
                        value={ffTitle}
                        onChange={(e) => setFfTitle(e.target.value)}
                        placeholder="টুর্নামেন্টের নাম"
                        className="col-span-2 rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-white outline-none"
                      />
                      <select
                        value={ffMode}
                        onChange={(e) => setFfMode(e.target.value as 'Solo' | 'Duo' | 'Squad')}
                        className="rounded-xl border border-white/15 bg-[#111827] px-3 py-2 text-white outline-none"
                      >
                        <option value="Solo">Solo</option>
                        <option value="Duo">Duo</option>
                        <option value="Squad">Squad</option>
                      </select>
                      <input
                        type="text"
                        value={ffMap}
                        onChange={(e) => setFfMap(e.target.value)}
                        placeholder="ম্যাপ (Bermuda)"
                        className="rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-white outline-none"
                      />
                      <input
                        type="number"
                        value={ffFee}
                        onChange={(e) => setFfFee(e.target.value)}
                        placeholder="এন্ট্রি ফি (৳)"
                        className="font-mono-num rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-white outline-none"
                      />
                      <input
                        type="number"
                        value={ffPrize}
                        onChange={(e) => setFfPrize(e.target.value)}
                        placeholder="প্রাইজ পুল (৳)"
                        className="font-mono-num rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-white outline-none"
                      />
                      <input
                        type="number"
                        value={ffSlots}
                        onChange={(e) => setFfSlots(e.target.value)}
                        placeholder="স্লট সংখ্যা"
                        className="font-mono-num rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-white outline-none"
                      />
                      <input
                        type="text"
                        value={ffTime}
                        onChange={(e) => setFfTime(e.target.value)}
                        placeholder="ম্যাচের সময়"
                        className="rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-white outline-none"
                      />
                      <input
                        type="text"
                        value={ffRoomId}
                        onChange={(e) => setFfRoomId(e.target.value)}
                        placeholder="Room ID (ঐচ্ছিক)"
                        className="font-mono-num rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-white outline-none"
                      />
                      <input
                        type="text"
                        value={ffRoomPass}
                        onChange={(e) => setFfRoomPass(e.target.value)}
                        placeholder="Room Password"
                        className="font-mono-num rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-white outline-none"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        if (!ffTitle.trim()) return;
                        void adminSaveTournament({
                          id: ffId || `ff_${Date.now()}`,
                          title: ffTitle.trim(),
                          mode: ffMode,
                          mapName: ffMap.trim() || 'Bermuda',
                          entryFee: Number(ffFee) || 0,
                          prizePool: Number(ffPrize) || 500,
                          maxSlots: Number(ffSlots) || 48,
                          joinedCount: ffId ? (ffTournaments.find((x) => x.id === ffId)?.joinedCount ?? 0) : 0,
                          startTime: ffTime.trim() || 'রাত ৯:০০টা',
                          status: 'open',
                          roomId: ffRoomId.trim() || undefined,
                          roomPass: ffRoomPass.trim() || undefined,
                        });
                        setFfId(null);
                        setFfTitle('');
                        setFfRoomId('');
                        setFfRoomPass('');
                      }}
                      className="kotipoti-gold-btn min-h-[42px] w-full rounded-full text-xs font-bold"
                    >
                      {ffId ? 'আপডেট সেভ করুন' : 'নতুন টুর্নামেন্ট যুক্ত করুন'}
                    </button>
                  </div>

                  <div className="space-y-3">
                    {ffTournaments.map((t) => {
                      const tourRegs = adminFfRegistrations.filter((r) => r.tournamentId === t.id);
                      const pickedUid = ffWinnerPick[t.id] ?? tourRegs[0]?.ownerId ?? '';
                      const prizeVal = ffWinnerPrize[t.id] ?? String(t.prizePool);
                      return (
                        <div
                          key={t.id}
                          className="kotipoti-glass space-y-2.5 rounded-2xl p-3 text-xs"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="min-w-0">
                              <p className="truncate font-bold text-white">{t.title}</p>
                              <p className="text-[10px] text-slate-300">
                                {t.mode} · {t.mapName} · প্রাইজ {formatBdt(t.prizePool, false)} · স্লট {t.joinedCount}/{t.maxSlots}
                              </p>
                              {t.roomId && (
                                <p className="font-mono-num text-[10px] text-[#FDE047]">
                                  Room: {t.roomId} / {t.roomPass}
                                </p>
                              )}
                              {t.winnerIgn && (
                                <p className="text-[10px] font-black text-emerald-300">
                                  বিজয়ী: {t.winnerIgn} ({formatBdt(t.winnerPrize ?? 0, false)})
                                </p>
                              )}
                            </div>
                            <div className="flex shrink-0 items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => {
                                  setFfId(t.id);
                                  setFfTitle(t.title);
                                  setFfMode(t.mode);
                                  setFfMap(t.mapName);
                                  setFfFee(String(t.entryFee));
                                  setFfPrize(String(t.prizePool));
                                  setFfSlots(String(t.maxSlots));
                                  setFfTime(t.startTime);
                                  setFfRoomId(t.roomId || '');
                                  setFfRoomPass(t.roomPass || '');
                                }}
                                className="rounded-lg border border-white/15 bg-white/10 px-2.5 py-1.5 text-[10px] font-bold text-[#22D3EE]"
                              >
                                এডিট
                              </button>
                              <button
                                type="button"
                                onClick={() => void adminDeleteTournament(t.id)}
                                className="flex h-8 w-8 items-center justify-center rounded-lg bg-rose-500/20 text-rose-300"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>

                          {/* Registered Players + Winner Selection */}
                          <div className="space-y-2 rounded-xl border border-white/10 bg-black/35 p-2.5">
                            <p className="text-[10px] font-bold text-amber-200">
                              নিবন্ধিত খেলোয়াড় ({tourRegs.length})
                            </p>
                            {tourRegs.length === 0 ? (
                              <p className="text-[10px] text-slate-400">এখনো কেউ নিবন্ধন করেনি।</p>
                            ) : (
                              <>
                                <div className="max-h-24 space-y-1 overflow-y-auto text-[10px]">
                                  {tourRegs.map((r) => (
                                    <div key={r.id} className="flex justify-between rounded bg-white/5 px-2 py-1">
                                      <span className="font-bold text-white">{r.ffIgn} ({r.ownerName})</span>
                                      <span className="font-mono-num text-cyan-200">UID: {r.ffUid}</span>
                                    </div>
                                  ))}
                                </div>
                                <div className="flex flex-wrap gap-1.5 pt-1">
                                  <select
                                    value={pickedUid}
                                    onChange={(e) => setFfWinnerPick((p) => ({ ...p, [t.id]: e.target.value }))}
                                    className="flex-1 rounded-lg border border-white/15 bg-[#111827] px-2 py-1.5 text-[10px] text-white"
                                  >
                                    {tourRegs.map((r) => (
                                      <option key={r.id} value={r.ownerId}>
                                        {r.ffIgn} (UID: {r.ffUid})
                                      </option>
                                    ))}
                                  </select>
                                  <input
                                    type="number"
                                    value={prizeVal}
                                    onChange={(e) => setFfWinnerPrize((p) => ({ ...p, [t.id]: e.target.value }))}
                                    className="font-mono-num w-20 rounded-lg border border-white/15 bg-black/40 px-2 py-1.5 text-[10px] text-amber-200"
                                    placeholder="৳"
                                  />
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const reg = tourRegs.find((x) => x.ownerId === pickedUid);
                                      if (!reg) return;
                                      void adminAwardTournamentWinner({
                                        tournament: t,
                                        winnerUid: reg.ownerId,
                                        winnerIgn: reg.ffIgn,
                                        prizeAmount: Math.max(0, Number(prizeVal) || t.prizePool),
                                      });
                                    }}
                                    className="rounded-lg bg-emerald-600 px-3 py-1.5 text-[10px] font-black text-white"
                                  >
                                    বিজয়ী ঘোষণা ও পুরস্কার দিন
                                  </button>
                                </div>
                              </>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {tab === 'feedback' && (
                <div className="space-y-3">
                  {feedbacks.length === 0 ? (
                    <p className="py-8 text-center text-xs text-slate-400">
                      এখনো কোনো অভিযোগ বা পরামর্শ আসেনি।
                    </p>
                  ) : (
                    feedbacks.map((fb) => (
                      <div key={fb.id} className="kotipoti-glass space-y-2 rounded-2xl p-3.5 text-xs">
                        <div className="flex items-center justify-between gap-2">
                          <div>
                            <span className="font-bold text-white">{fb.ownerName}</span>
                            <span className="ml-2 rounded bg-white/10 px-2 py-0.5 text-[10px] text-amber-200">
                              {fb.category}
                            </span>
                          </div>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[9px] font-black ${
                              fb.status === 'reviewed'
                                ? 'bg-emerald-500/20 text-emerald-300'
                                : 'bg-amber-500/20 text-amber-200'
                            }`}
                          >
                            {fb.status === 'reviewed' ? 'পর্যালোচিত' : 'অপেক্ষমাণ'}
                          </span>
                        </div>
                        <p className="whitespace-pre-wrap text-slate-200">{fb.message}</p>
                        {fb.attachmentName && (
                          <p className="text-[10px] text-cyan-300">সংযুক্ত ফাইল: {fb.attachmentName}</p>
                        )}
                        <div className="flex items-center justify-end gap-2 pt-1">
                          {fb.status !== 'reviewed' && (
                            <button
                              type="button"
                              onClick={() => void adminMarkFeedbackReviewed(fb.id)}
                              className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-[10px] font-bold text-white"
                            >
                              <Check className="h-3 w-3" /> পর্যালোচিত
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => void adminDeleteFeedback(fb.id)}
                            className="flex h-7 w-7 items-center justify-center rounded-lg bg-rose-500/20 text-rose-300"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}

              {tab === 'winners' && (
                <div className="space-y-4">
                  <div className="kotipoti-glass space-y-2.5 rounded-2xl border-amber-400/35 p-4 text-xs">
                    <p className="font-bold text-[#FDE68A]">নতুন সর্বশেষ বিজয়ী যোগ করুন</p>
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="text"
                        value={wnName}
                        onChange={(e) => setWnName(e.target.value)}
                        placeholder="নাম (যেমন: ****rul)"
                        className="rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-white outline-none"
                      />
                      <input
                        type="text"
                        value={wnGame}
                        onChange={(e) => setWnGame(e.target.value)}
                        placeholder="গেমের নাম"
                        className="rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-white outline-none"
                      />
                      <input
                        type="number"
                        value={wnAmount}
                        onChange={(e) => setWnAmount(e.target.value)}
                        placeholder="পরিমাণ (৳)"
                        className="font-mono-num rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-white outline-none"
                      />
                      <input
                        type="text"
                        value={wnImage}
                        onChange={(e) => setWnImage(e.target.value)}
                        placeholder="ছবির URL (ঐচ্ছিক)"
                        className="rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-white outline-none"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        if (!wnName.trim() || !wnGame.trim()) return;
                        void adminSaveWinner({
                          maskedName: wnName.trim(),
                          gameTitle: wnGame.trim(),
                          amount: Math.max(1, Number(wnAmount) || 500),
                          imageUrl: wnImage.trim() || undefined,
                        });
                        setWnName('');
                        setWnImage('');
                      }}
                      className="kotipoti-gold-btn min-h-[40px] w-full rounded-full text-xs font-bold"
                    >
                      বিজয়ী যুক্ত করুন
                    </button>
                  </div>

                  <div className="space-y-2">
                    {latestWinners.length === 0 ? (
                      <p className="py-6 text-center text-xs text-slate-400">
                        এখনো কোনো বিজয়ীর রেকর্ড যোগ করা হয়নি।
                      </p>
                    ) : (
                      latestWinners.map((w) => (
                        <div
                          key={w.id}
                          className="kotipoti-glass flex items-center justify-between gap-2 rounded-2xl p-3 text-xs"
                        >
                          <div>
                            <p className="font-bold text-white">{w.maskedName} · {w.gameTitle}</p>
                            <p className="font-mono-num text-[11px] font-black text-[#FDE047]">
                              {formatBdt(w.amount, false)}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => void adminDeleteWinner(w.id)}
                            className="flex h-8 w-8 items-center justify-center rounded-lg bg-rose-500/20 text-rose-300"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}

              {tab === 'winrate' && (() => {
                const overrides = parseGameWinRates(draft.gameWinRatesJson);
                const overrideCount = Object.keys(overrides).length;
                const q = winRateSearch.trim().toLowerCase();
                const filteredGames = q
                  ? ALL_GAMES.filter((g) => g.label.toLowerCase().includes(q) || g.id.toLowerCase().includes(q))
                  : ALL_GAMES;
                const globalRate = clampWinRate(draft.globalWinRate);
                const crashMax = clampCrashMaxMultiplier(draft.crashMaxMultiplier);

                const updateOverride = (gameId: string, value: number | null) => {
                  const next = { ...overrides };
                  if (value === null) {
                    delete next[gameId];
                  } else {
                    next[gameId] = clampWinRate(value);
                  }
                  setDraft((prev) => ({ ...prev, gameWinRatesJson: serializeGameWinRates(next) }));
                };

                const rateBadgeCls = (rate: number) =>
                  rate >= 70
                    ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400/40'
                    : rate >= 40
                      ? 'bg-amber-500/20 text-amber-200 border-amber-400/40'
                      : 'bg-rose-500/20 text-rose-200 border-rose-400/40';

                return (
                  <div className="space-y-4">
                    {/* Global Master Win Rate Card */}
                    <div className="kotipoti-glass space-y-3 rounded-2xl border border-[#FDE68A]/25 p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <p className="text-sm font-black text-white">গ্লোবাল গেম জেতার রেট (%)</p>
                          <p className="text-[11px] text-slate-400">
                            যে গেমে আলাদা কাস্টম রেট দেওয়া নেই, সেই সব গেম এই % অনুযায়ী চলবে।
                          </p>
                        </div>
                        <span className={`font-mono-num rounded-full border px-3 py-1 text-sm font-black ${rateBadgeCls(globalRate)}`}>
                          {globalRate}%
                        </span>
                      </div>

                      <div className="flex items-center gap-3">
                        <input
                          type="range"
                          min={0}
                          max={100}
                          step={1}
                          value={globalRate}
                          onChange={(e) => setDraft((prev) => ({ ...prev, globalWinRate: clampWinRate(e.target.value) }))}
                          className="h-2 flex-1 cursor-pointer accent-[#F59E0B]"
                        />
                        <input
                          type="number"
                          min={0}
                          max={100}
                          value={globalRate}
                          onChange={(e) => setDraft((prev) => ({ ...prev, globalWinRate: clampWinRate(e.target.value) }))}
                          className="font-mono-num h-9 w-16 rounded-lg border border-white/15 bg-black/40 px-2 text-center text-sm font-black text-[#FDE68A]"
                        />
                      </div>

                      <div className="flex flex-wrap gap-1.5">
                        {[0, 15, 30, 50, 75, 90, 100].map((preset) => (
                          <button
                            key={preset}
                            type="button"
                            onClick={() => setDraft((prev) => ({ ...prev, globalWinRate: preset }))}
                            className={`font-mono-num rounded-lg border px-2.5 py-1 text-[11px] font-bold transition-colors ${
                              globalRate === preset
                                ? 'border-[#FDE68A] bg-[#F59E0B]/25 text-[#FDE68A]'
                                : 'border-white/10 bg-white/5 text-slate-300 hover:text-white'
                            }`}
                          >
                            {preset}%
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Crash / Aviator Max Multiplier Card */}
                    <div className="kotipoti-glass space-y-3 rounded-2xl border border-rose-400/25 p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <p className="text-sm font-black text-white">ক্রাশ / Aviator সর্বোচ্চ মাল্টিপ্লায়ার</p>
                          <p className="text-[11px] text-slate-400">
                            উইন রেট বেশি থাকলে (যেমন 85–100%) রকেট ১০০০× বা তার বেশি পর্যন্ত উঠতে পারবে।
                          </p>
                        </div>
                        <span className="font-mono-num rounded-full border border-rose-400/40 bg-rose-500/20 px-3 py-1 text-sm font-black text-rose-200">
                          {crashMax.toLocaleString('en-IN')}×
                        </span>
                      </div>

                      <div className="flex items-center gap-3">
                        <input
                          type="range"
                          min={10}
                          max={10000}
                          step={10}
                          value={crashMax}
                          onChange={(e) =>
                            setDraft((prev) => ({ ...prev, crashMaxMultiplier: clampCrashMaxMultiplier(e.target.value) }))
                          }
                          className="h-2 flex-1 cursor-pointer accent-[#F43F5E]"
                        />
                        <input
                          type="number"
                          min={10}
                          max={10000}
                          value={crashMax}
                          onChange={(e) =>
                            setDraft((prev) => ({ ...prev, crashMaxMultiplier: clampCrashMaxMultiplier(e.target.value) }))
                          }
                          className="font-mono-num h-9 w-20 rounded-lg border border-white/15 bg-black/40 px-2 text-center text-sm font-black text-rose-200"
                        />
                      </div>

                      <div className="flex flex-wrap gap-1.5">
                        {[18, 100, 500, 1000, 2500, 5000, 10000].map((cap) => (
                          <button
                            key={cap}
                            type="button"
                            onClick={() => setDraft((prev) => ({ ...prev, crashMaxMultiplier: cap }))}
                            className={`font-mono-num rounded-lg border px-2.5 py-1 text-[11px] font-bold transition-colors ${
                              crashMax === cap
                                ? 'border-rose-400 bg-rose-500/25 text-rose-100'
                                : 'border-white/10 bg-white/5 text-slate-300 hover:text-white'
                            }`}
                          >
                            {cap.toLocaleString('en-IN')}×
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Save Button */}
                    <button
                      type="button"
                      onClick={() => void adminSaveSettings(draft)}
                      className="kotipoti-gold-btn flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full text-sm font-black"
                    >
                      <Save className="h-4 w-4" />
                      সকল উইন রেট ও ক্রাশ লিমিট সংরক্ষণ করুন
                    </button>

                    {/* Per-Game Overrides */}
                    <div className="space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-xs font-bold text-white">
                          প্রতিটি গেমের আলাদা রেট ({overrideCount} টি কাস্টম)
                        </p>
                        {overrideCount > 0 && (
                          <button
                            type="button"
                            onClick={() => setDraft((prev) => ({ ...prev, gameWinRatesJson: '{}' }))}
                            className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-white/5 px-2.5 py-1 text-[11px] font-bold text-slate-300 hover:text-white"
                          >
                            <RotateCcw className="h-3 w-3" />
                            সব গ্লোবালে রিসেট
                          </button>
                        )}
                      </div>

                      <input
                        type="text"
                        value={winRateSearch}
                        onChange={(e) => setWinRateSearch(e.target.value)}
                        placeholder="গেম খুঁজুন (যেমন: Crash, WinGo, Boxing)..."
                        className="h-10 w-full rounded-xl border border-white/15 bg-black/35 px-3 text-xs text-white placeholder:text-slate-400 focus:border-[#F59E0B] focus:outline-none"
                      />

                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        {filteredGames.map((g) => {
                          const hasCustom = Object.prototype.hasOwnProperty.call(overrides, g.id);
                          const effective = hasCustom ? overrides[g.id] : globalRate;
                          return (
                            <div
                              key={g.id}
                              className={`space-y-2 rounded-xl border p-3 ${
                                hasCustom
                                  ? 'border-[#FDE68A]/35 bg-[#F59E0B]/5'
                                  : 'border-white/10 bg-white/[0.03]'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="truncate text-xs font-bold text-white">{g.label}</span>
                                <span className={`font-mono-num shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-black ${rateBadgeCls(effective)}`}>
                                  {hasCustom ? `${effective}%` : `গ্লোবাল ${effective}%`}
                                </span>
                              </div>
                              <div className="flex items-center gap-2">
                                <input
                                  type="range"
                                  min={0}
                                  max={100}
                                  step={1}
                                  value={effective}
                                  onChange={(e) => updateOverride(g.id, Number(e.target.value))}
                                  className="h-1.5 flex-1 cursor-pointer accent-[#10B981]"
                                />
                                {hasCustom ? (
                                  <button
                                    type="button"
                                    onClick={() => updateOverride(g.id, null)}
                                    className="rounded-md border border-white/15 px-2 py-0.5 text-[10px] font-bold text-slate-300 hover:text-white"
                                  >
                                    রিসেট
                                  </button>
                                ) : (
                                  <span className="font-mono-num w-9 text-right text-[10px] text-slate-400">
                                    {effective}%
                                  </span>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                );
              })()}

              {tab === 'games' && (
                <div className="space-y-3">
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {ALL_GAMES.map((g) => {
                      const disabled = draft.disabledGames.includes(g.id);
                      return (
                        <button
                          key={g.id}
                          type="button"
                          onClick={() => toggleGame(g.id)}
                          className={`flex items-center justify-between rounded-xl border px-3.5 py-3 text-xs font-bold ${
                            disabled
                              ? 'border-rose-500/35 bg-rose-500/10 text-rose-200'
                              : 'border-emerald-500/35 bg-emerald-500/10 text-emerald-200'
                          }`}
                        >
                          <span>{g.label}</span>
                          <span>{disabled ? 'বন্ধ' : 'চালু'}</span>
                        </button>
                      );
                    })}
                  </div>
                  <button
                    type="button"
                    onClick={() => void adminSaveSettings(draft)}
                    className="kotipoti-gold-btn min-h-[44px] w-full rounded-full text-sm font-bold"
                  >
                    গেম সেটিংস সংরক্ষণ করুন
                  </button>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
