import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInAnonymously,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import { auth, googleProvider, testFirestoreConnection } from '../firebase/config';
import {
  adminAdjustUserBalance,
  adminAwardFfWinner,
  adminCreateSportsMatch,
  adminDeleteBanner as cloudAdminDeleteBanner,
  adminDeleteFeedback as cloudAdminDeleteFeedback,
  adminDeleteFfTournament as cloudAdminDeleteFfTournament,
  adminDeleteGiftCode as cloudAdminDeleteGiftCode,
  adminDeleteLatestWinner as cloudAdminDeleteLatestWinner,
  adminDeleteSportsMatch,
  adminListAllFfRegistrations,
  adminListAllUsers,
  adminListAllWalletRequests,
  adminListFeedbacks,
  adminListGiftCodes,
  adminListReferralClaims,
  adminMarkFeedbackReviewed as cloudAdminMarkFeedbackReviewed,
  adminResetUserTurnover as cloudAdminResetUserTurnover,
  adminReviewReferralClaim,
  adminReviewWalletRequest,
  adminSaveBanner as cloudAdminSaveBanner,
  adminSaveFfTournament as cloudAdminSaveFfTournament,
  adminSaveGiftCode as cloudAdminSaveGiftCode,
  adminSaveLatestWinner as cloudAdminSaveLatestWinner,
  adminSettleAllUsersForMatch,
  adminUpdateSportsMatch,
  claimCloudMonthlyReward,
  claimCloudVipReward,
  createReferralClaim,
  createWalletRequest,
  loadAppSettings,
  loadBanners,
  loadFfTournaments,
  loadLatestWinners,
  loadOrCreateUserProfile,
  loadSportsMatches,
  loadUserFfRegistrations,
  loadUserSubcollections,
  normalizeGiftCodeId,
  recordCloudPlayRound,
  redeemCloudGiftCode,
  registerFfTournament,
  saveAppSettings,
  settleTradingPlayTransaction,
  settleUserPendingSportsBets,
  submitCloudFeedback,
  subscribeAppSettings,
  subscribeSportsMatches,
  toggleCloudFavorite,
  updatePrivateInfo,
  updateProfilePreferences,
  type CloudAppSettings,
  type CloudBanner,
  type CloudClaimedReward,
  type CloudFeedback,
  type CloudFfRegistration,
  type CloudFfTournament,
  type CloudGiftCode,
  type CloudLatestWinner,
  type CloudPlayHistoryItem,
  type CloudReferralClaim,
  type CloudSportsMatch,
  type CloudTransaction,
  type CloudUserProfile,
  type CloudWalletRequest,
  type LanguageCode,
  type SportsType,
  type UserTier,
} from '../firebase/kotipotiSync';
import {
  ADMIN_EMAIL,
  DEFAULT_APP_SETTINGS,
  DEFAULT_BANNERS,
  type KotipotiModuleItem,
} from '../data/kotipotiData';
import {
  calculateBonusAndTurnover,
  computeVipProgress,
  generateReferralCode,
  getTurnoverStatus,
  VIP_TIERS,
} from '../utils/kotipotiFormat';
import type { RewardDayState } from '../utils/sportsAdminMarkets';
import {
  hashTxPin,
  MAX_BOUND_WALLETS,
  parseBoundWallets,
  serializeBoundWallets,
  type BoundWalletItem,
  type ReferralMilestone,
} from '../utils/referralAndWallet';
import { resolveSportsBetSettlement } from '../utils/sportsSettlement';
import { fetchDailyAutoSportsMatches, mergeAutoSportsMatches } from '../utils/autoSportsApi';
import { computeWalletRequestSubmitDelta } from '../utils/walletLedger';

export type AppStage = 'splash' | 'auth' | 'app';

export interface KotipotiProfile {
  uid: string;
  displayName: string;
  phone?: string;
  email?: string;
  boundWalletMethod?: string;
  boundWalletNumber?: string;
  boundWallets?: BoundWalletItem[];
  cryptoWallet?: string;
  hasTxPin?: boolean;
  txPinHash?: string;
  referralCode: string;
  tier: UserTier;
  demoBalance: number;
  todayEarnings: number;
  yesterdayEarnings: number;
  memberCount: number;
  eligibleReferrals: number;
  totalWagered: number;
  totalWon: number;
  turnoverRequired: number;
  turnoverCompleted: number;
  hasUsedFirstDepositBonus: boolean;
  language: LanguageCode;
  joinedAtIso: string;
  authSource: 'firebase-google' | 'firebase-phone' | 'local-account';
}

export type AdminUserRow = CloudUserProfile & { email?: string; phone?: string };

interface KotipotiContextValue {
  stage: AppStage;
  setStage: (stage: AppStage) => void;
  authReady: boolean;
  firebaseUser: User | null;
  profile: KotipotiProfile | null;
  isAdmin: boolean;
  adminModalOpen: boolean;
  setAdminModalOpen: (open: boolean) => void;
  appSettings: CloudAppSettings;
  banners: CloudBanner[];
  favorites: string[];
  recentIds: string[];
  transactions: CloudTransaction[];
  walletRequests: CloudWalletRequest[];
  playHistory: CloudPlayHistoryItem[];
  claimedRewards: CloudClaimedReward[];
  cloudStatus: 'connected' | 'local' | 'syncing';
  toastMessage: string | null;
  showToast: (msg: string) => void;
  signInWithGoogle: (forAdmin?: boolean) => Promise<void>;
  registerAccount: (params: {
    mode: 'register' | 'login';
    displayName: string;
    phone: string;
    password: string;
    referralCode?: string;
  }) => Promise<{ ok: boolean; message?: string }>;
  logout: () => Promise<void>;
  toggleFavorite: (item: KotipotiModuleItem) => Promise<void>;
  recordRecent: (itemId: string) => void;
  setLanguage: (lang: LanguageCode) => Promise<void>;
  updateDisplayName: (name: string) => Promise<void>;
  updateBoundWallet: (method: string, number: string) => Promise<void>;
  addBoundWallet: (method: string, number: string) => Promise<{ ok: boolean; message: string }>;
  removeBoundWallet: (walletId: string) => Promise<void>;
  updateSecurityMeta: (patch: { cryptoWallet?: string; hasTxPin?: boolean }) => Promise<void>;
  setTransactionPin: (pin: string) => Promise<{ ok: boolean; message: string }>;
  verifyTransactionPin: (pin: string) => Promise<boolean>;
  submitDepositRequest: (params: {
    method: string;
    amount: number;
    trxId: string;
    wantsBonus?: boolean;
  }) => Promise<{ ok: boolean; message: string }>;
  submitWithdrawRequest: (params: { method: string; amount: number; accountNumber: string }) => Promise<{ ok: boolean; message: string }>;
  placeVirtualPlay: (params: {
    playId?: string;
    gameId: string;
    gameTitle: string;
    selection: string;
    outcome: string;
    stake: number;
    payout: number;
    status: 'won' | 'lost' | 'pending';
  }) => Promise<{ ok: boolean; message?: string; nextBalance?: number; playId?: string }>;
  settleTradingPlay: (params: {
    playId: string;
    method: string;
    status: 'won' | 'lost';
    payout: number;
    outcome: string;
  }) => Promise<{ ok: boolean; nextBalance?: number }>;
  refreshBalance: () => Promise<void>;
  // Admin methods
  adminUsers: AdminUserRow[];
  adminRequests: CloudWalletRequest[];
  adminReferralClaims: CloudReferralClaim[];
  sportsMatches: CloudSportsMatch[];
  autoSportsLoading: boolean;
  refreshAutoSports: (force?: boolean) => Promise<number>;
  adminLoading: boolean;
  adminRefresh: () => Promise<void>;
  adminSaveSettings: (settings: CloudAppSettings) => Promise<void>;
  adminSaveBanner: (banner: CloudBanner) => Promise<void>;
  adminDeleteBanner: (bannerId: string) => Promise<void>;
  adminSeedDefaultBanners: () => Promise<void>;
  adminReviewRequest: (request: CloudWalletRequest, decision: 'approved' | 'rejected', note?: string) => Promise<void>;
  adminReviewReferral: (claim: CloudReferralClaim, decision: 'approved' | 'rejected') => Promise<void>;
  adminAdjustBalance: (uid: string, nextBalance: number, note: string) => Promise<void>;
  adminResetUserTurnover: (uid: string) => Promise<void>;
  adminCreateMatch: (input: {
    sport: SportsType;
    league: string;
    homeTeam: string;
    awayTeam: string;
    kickoffText: string;
    liveScore?: string;
    note?: string;
    marketsJson?: string;
    homeMultiplier: number;
    drawMultiplier: number;
    awayMultiplier: number;
  }) => Promise<void>;
  adminUpdateMatch: (
    match: CloudSportsMatch,
    patch: Partial<
      Pick<
        CloudSportsMatch,
        | 'league'
        | 'kickoffText'
        | 'liveScore'
        | 'note'
        | 'marketsJson'
        | 'homeMultiplier'
        | 'drawMultiplier'
        | 'awayMultiplier'
        | 'status'
        | 'winner'
      >
    >,
  ) => Promise<void>;
  adminSettleMatch: (match: CloudSportsMatch, winner: 'home' | 'draw' | 'away') => Promise<void>;
  adminDeleteMatch: (matchId: string) => Promise<void>;
  // Gift Codes, VIP Levels, Monthly Reward Days & Free Fire Tournaments
  giftCodes: CloudGiftCode[];
  ffTournaments: CloudFfTournament[];
  ffRegistrations: CloudFfRegistration[];
  adminFfRegistrations: CloudFfRegistration[];
  feedbacks: CloudFeedback[];
  latestWinners: CloudLatestWinner[];
  claimGiftCode: (code: string) => Promise<{ ok: boolean; amount?: number; message: string }>;
  claimVipLevelReward: (level: number) => Promise<{ ok: boolean; message: string }>;
  claimMonthlyRewardDay: (dayState: RewardDayState) => Promise<{ ok: boolean; message: string }>;
  claimReferralMilestone: (milestone: ReferralMilestone) => Promise<{ ok: boolean; message: string }>;
  registerFreeFire: (params: {
    tournament: CloudFfTournament;
    ffUid: string;
    ffIgn: string;
  }) => Promise<{ ok: boolean; message: string }>;
  submitFeedback: (params: {
    category: string;
    message: string;
    attachmentName?: string;
  }) => Promise<{ ok: boolean; message: string }>;
  adminSaveGiftCode: (params: {
    code: string;
    amount: number;
    maxClaims: number;
    active: boolean;
    note?: string;
  }) => Promise<void>;
  adminDeleteGiftCode: (codeId: string) => Promise<void>;
  adminSaveTournament: (t: Omit<CloudFfTournament, 'createdAtIso'>) => Promise<void>;
  adminDeleteTournament: (tourId: string) => Promise<void>;
  adminAwardTournamentWinner: (params: {
    tournament: CloudFfTournament;
    winnerUid: string;
    winnerIgn: string;
    prizeAmount: number;
  }) => Promise<void>;
  adminMarkFeedbackReviewed: (fbId: string) => Promise<void>;
  adminDeleteFeedback: (fbId: string) => Promise<void>;
  adminSaveWinner: (input: {
    id?: string;
    maskedName: string;
    gameTitle: string;
    amount: number;
    imageUrl?: string;
  }) => Promise<void>;
  adminDeleteWinner: (id: string) => Promise<void>;
}

const SPLASH_SESSION_KEY = 'kp_splash_done';

const DEFAULT_FF_TOURNAMENTS: CloudFfTournament[] = [
  {
    id: 'ff_bd_solo_01',
    title: 'বাংলাদেশ ক্যাম্পাস কাপ — সোলো',
    mode: 'Solo',
    mapName: 'Bermuda',
    entryFee: 0,
    prizePool: 1500,
    maxSlots: 48,
    joinedCount: 14,
    startTime: 'প্রতিদিন রাত ৯:০০টা',
    status: 'open',
    createdAtIso: '2026-12-25T10:00:00.000Z',
  },
  {
    id: 'ff_bd_squad_02',
    title: 'কোটিপতি ফ্রি ফায়ার স্কোয়াড চ্যাম্পিয়নশিপ',
    mode: 'Squad',
    mapName: 'Purgatory',
    entryFee: 50,
    prizePool: 5000,
    maxSlots: 48,
    joinedCount: 22,
    startTime: 'শুক্রবার রাত ৮:৩০টা',
    status: 'open',
    createdAtIso: '2026-12-25T09:00:00.000Z',
  },
];

const LOCAL_STATE_KEY = 'kotipoti_state_v2';

interface LocalSnapshot {
  profile: KotipotiProfile | null;
  appSettings: CloudAppSettings;
  banners: CloudBanner[];
  favorites: string[];
  recentIds: string[];
  transactions: CloudTransaction[];
  walletRequests: CloudWalletRequest[];
  playHistory: CloudPlayHistoryItem[];
  claimedRewards: CloudClaimedReward[];
  sportsMatches: CloudSportsMatch[];
}

function readLocalSnapshot(): LocalSnapshot {
  const empty: LocalSnapshot = {
    profile: null,
    appSettings: { ...DEFAULT_APP_SETTINGS },
    banners: DEFAULT_BANNERS,
    favorites: [],
    recentIds: [],
    transactions: [],
    walletRequests: [],
    playHistory: [],
    claimedRewards: [],
    sportsMatches: [],
  };
  try {
    const raw = localStorage.getItem(LOCAL_STATE_KEY);
    if (!raw) return empty;
    const parsed = JSON.parse(raw) as Partial<LocalSnapshot>;
    const normalizedProfile = parsed.profile
      ? {
          ...parsed.profile,
          turnoverRequired: Number(parsed.profile.turnoverRequired ?? 0),
          turnoverCompleted: Number(parsed.profile.turnoverCompleted ?? 0),
          hasUsedFirstDepositBonus: Boolean(parsed.profile.hasUsedFirstDepositBonus),
        }
      : null;
    return {
      profile: normalizedProfile,
      appSettings: { ...DEFAULT_APP_SETTINGS, ...(parsed.appSettings ?? {}) },
      banners:
        Array.isArray(parsed.banners) && parsed.banners.length > 0
          ? parsed.banners
          : DEFAULT_BANNERS,
      favorites: Array.isArray(parsed.favorites) ? parsed.favorites : [],
      recentIds: Array.isArray(parsed.recentIds) ? parsed.recentIds : [],
      transactions: Array.isArray(parsed.transactions) ? parsed.transactions : [],
      walletRequests: Array.isArray(parsed.walletRequests) ? parsed.walletRequests : [],
      playHistory: Array.isArray(parsed.playHistory) ? parsed.playHistory : [],
      claimedRewards: Array.isArray(parsed.claimedRewards) ? parsed.claimedRewards : [],
      sportsMatches: Array.isArray(parsed.sportsMatches) ? parsed.sportsMatches : [],
    };
  } catch {
    return empty;
  }
}

const KotipotiContext = createContext<KotipotiContextValue | null>(null);

export function KotipotiProvider({ children }: { children: ReactNode }) {
  const initialLocal = useMemo(() => readLocalSnapshot(), []);
  const autostart =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('autostart') === '1';

  const splashDone =
    typeof window !== 'undefined' &&
    (autostart ||
      Boolean(initialLocal.profile) ||
      window.sessionStorage.getItem(SPLASH_SESSION_KEY) === '1');

  const [stage, setStageState] = useState<AppStage>(
    initialLocal.profile ? 'app' : splashDone ? 'auth' : 'splash',
  );
  const setStage = useCallback((next: AppStage) => {
    if (next !== 'splash' && typeof window !== 'undefined') {
      try {
        window.sessionStorage.setItem(SPLASH_SESSION_KEY, '1');
      } catch {
        // ignore
      }
    }
    setStageState(next);
  }, []);

  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<KotipotiProfile | null>(initialLocal.profile);
  const [adminModalOpen, setAdminModalOpen] = useState(false);
  const [appSettings, setAppSettings] = useState<CloudAppSettings>(initialLocal.appSettings);
  const [banners, setBanners] = useState<CloudBanner[]>(initialLocal.banners);
  const [favorites, setFavorites] = useState<string[]>(initialLocal.favorites);
  const [recentIds, setRecentIds] = useState<string[]>(initialLocal.recentIds);
  const [transactions, setTransactions] = useState<CloudTransaction[]>(initialLocal.transactions);
  const [walletRequests, setWalletRequests] = useState<CloudWalletRequest[]>(initialLocal.walletRequests);
  const [playHistory, setPlayHistory] = useState<CloudPlayHistoryItem[]>(initialLocal.playHistory);
  const [claimedRewards, setClaimedRewards] = useState<CloudClaimedReward[]>(initialLocal.claimedRewards);
  const [cloudStatus, setCloudStatus] = useState<'connected' | 'local' | 'syncing'>('local');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const [adminUsers, setAdminUsers] = useState<AdminUserRow[]>([]);
  const [adminRequests, setAdminRequests] = useState<CloudWalletRequest[]>([]);
  const [adminReferralClaims, setAdminReferralClaims] = useState<CloudReferralClaim[]>([]);
  const [sportsMatches, setSportsMatches] = useState<CloudSportsMatch[]>(initialLocal.sportsMatches);
  const [autoSportsMatches, setAutoSportsMatches] = useState<CloudSportsMatch[]>([]);
  const [autoSportsLoading, setAutoSportsLoading] = useState(false);
  const [giftCodes, setGiftCodes] = useState<CloudGiftCode[]>([]);
  const [ffTournaments, setFfTournaments] = useState<CloudFfTournament[]>(DEFAULT_FF_TOURNAMENTS);
  const [ffRegistrations, setFfRegistrations] = useState<CloudFfRegistration[]>([]);
  const [adminFfRegistrations, setAdminFfRegistrations] = useState<CloudFfRegistration[]>([]);
  const [feedbacks, setFeedbacks] = useState<CloudFeedback[]>([]);
  const [latestWinners, setLatestWinners] = useState<CloudLatestWinner[]>([]);
  const [adminLoading, setAdminLoading] = useState(false);

  const pendingPhoneMetaRef = useRef<{ displayName: string; phone: string } | null>(null);

  const isAdmin = Boolean(
    firebaseUser?.email &&
      firebaseUser.email.toLowerCase() === ADMIN_EMAIL.toLowerCase() &&
      firebaseUser.emailVerified,
  );

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 2800);
  }, []);

  // Persist local snapshot cleanly
  useEffect(() => {
    try {
      const snap: LocalSnapshot = {
        profile,
        appSettings,
        banners,
        favorites,
        recentIds,
        transactions: transactions.slice(0, 40),
        walletRequests: walletRequests.slice(0, 40),
        playHistory: playHistory.slice(0, 40),
        claimedRewards: claimedRewards.slice(0, 30),
        sportsMatches: sportsMatches.slice(0, 60),
      };
      localStorage.setItem(LOCAL_STATE_KEY, JSON.stringify(snap));
    } catch {
      // ignore storage errors
    }
  }, [profile, appSettings, banners, favorites, recentIds, transactions, walletRequests, playHistory, claimedRewards, sportsMatches]);

  const refreshAutoSports = useCallback(async (force = false): Promise<number> => {
    setAutoSportsLoading(true);
    try {
      const rows = await fetchDailyAutoSportsMatches(force);
      if (rows.length > 0) {
        setAutoSportsMatches(rows);
      }
      return rows.length;
    } catch {
      return 0;
    } finally {
      setAutoSportsLoading(false);
    }
  }, []);

  // Automatically fetch today's live sports fixtures (Cricket, Football, Basketball, Ice Hockey)
  useEffect(() => {
    void refreshAutoSports(false);
    const intervalId = window.setInterval(() => {
      void refreshAutoSports(true);
    }, 5 * 60 * 1000);
    return () => window.clearInterval(intervalId);
  }, [refreshAutoSports]);

  const allSportsMatches = useMemo(
    () => mergeAutoSportsMatches(sportsMatches, autoSportsMatches),
    [sportsMatches, autoSportsMatches],
  );

  // Load real app settings, banners & auth state
  useEffect(() => {
    void testFirestoreConnection();
    void loadAppSettings().then((s) => setAppSettings(s));
    const unsubSettings = subscribeAppSettings((s) => {
      setAppSettings(s);
    });
    void loadBanners().then((rows) => {
      if (rows.length > 0) setBanners(rows);
    });
    const unsubMatches = subscribeSportsMatches((rows) => {
      setSportsMatches(rows);
    });
    void loadFfTournaments().then((rows) => {
      if (rows.length > 0) setFfTournaments(rows);
    });
    void loadLatestWinners().then((rows) => {
      setLatestWinners(rows);
    });

    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      setAuthReady(true);

      if (user) {
        setCloudStatus('syncing');
        try {
          const pending = pendingPhoneMetaRef.current;
          const isSyntheticPhone = Boolean(user.email?.endsWith('@kotipoti.member') || user.isAnonymous);
          const resolvedName = pending?.displayName || user.displayName || 'কোটিপতি সদস্য';
          const resolvedPhone = pending?.phone || user.phoneNumber || null;
          const refCode = generateReferralCode(resolvedName || resolvedPhone || user.email || user.uid);
          const { profile: cp, privateInfo } = await loadOrCreateUserProfile({
            uid: user.uid,
            displayName: resolvedName,
            email: isSyntheticPhone ? null : user.email,
            phone: resolvedPhone,
            referralCode: refCode,
          });
          if (pending) {
            pendingPhoneMetaRef.current = null;
            if (cp.displayName !== pending.displayName) {
              await updateProfilePreferences(user.uid, { displayName: pending.displayName });
            }
            if (pending.phone && privateInfo.phone !== pending.phone) {
              await updatePrivateInfo(user.uid, { phone: pending.phone });
            }
          }
          const subs = await loadUserSubcollections(user.uid);
          setProfile({
            uid: cp.uid,
            displayName: pending?.displayName || cp.displayName,
            email: privateInfo.email ?? (isSyntheticPhone ? undefined : user.email ?? undefined),
            phone: pending?.phone || privateInfo.phone || undefined,
            boundWalletMethod: privateInfo.boundWalletMethod || undefined,
            boundWalletNumber: privateInfo.boundWalletNumber || undefined,
            boundWallets: parseBoundWallets(
              privateInfo.boundWalletsJson,
              privateInfo.boundWalletMethod,
              privateInfo.boundWalletNumber,
            ),
            cryptoWallet: privateInfo.cryptoWallet || undefined,
            hasTxPin: Boolean(privateInfo.hasTxPin || privateInfo.txPinHash),
            txPinHash: privateInfo.txPinHash || undefined,
            referralCode: cp.referralCode,
            tier: cp.tier,
            demoBalance: Number(cp.demoBalance ?? 0),
            todayEarnings: Number(cp.todayEarnings ?? 0),
            yesterdayEarnings: Number(cp.yesterdayEarnings ?? 0),
            memberCount: Number(cp.memberCount ?? 0),
            eligibleReferrals: Number(cp.eligibleReferrals ?? 0),
            totalWagered: Number(cp.totalWagered ?? 0),
            totalWon: Number(cp.totalWon ?? 0),
            turnoverRequired: Number(cp.turnoverRequired ?? 0),
            turnoverCompleted: Number(cp.turnoverCompleted ?? 0),
            hasUsedFirstDepositBonus: Boolean(cp.hasUsedFirstDepositBonus),
            language: cp.language,
            joinedAtIso: typeof cp.createdAt === 'string' ? cp.createdAt : new Date().toISOString(),
            authSource: isSyntheticPhone ? 'firebase-phone' : 'firebase-google',
          });
          setFavorites(subs.favorites.map((f) => f.itemId));
          setTransactions(subs.transactions);
          setClaimedRewards(subs.claimedRewards);
          setPlayHistory(subs.playHistory);
          setWalletRequests(subs.walletRequests);
          void loadUserFfRegistrations(user.uid).then((regs) => {
            if (regs.length > 0) setFfRegistrations(regs);
          });
          setCloudStatus('connected');
          setStageState((prev) => (prev === 'auth' ? 'app' : prev));
        } catch {
          setCloudStatus('local');
          showToast('ক্লাউড সিঙ্ক অস্থায়ীভাবে অফলাইন।');
        }
      }
    });
    return () => {
      unsub();
      unsubSettings();
      unsubMatches();
    };
  }, [showToast]);

  // Auto-settle any pending sports-pick bets for the signed-in user whenever matches settle live
  const settlingSportsRef = useRef(false);
  useEffect(() => {
    if (!firebaseUser || profile?.authSource === 'local-account') return;
    if (allSportsMatches.length === 0) return;
    const hasSettleableBet = playHistory.some(
      (p) =>
        p.gameId === 'sports-pick' &&
        p.status === 'pending' &&
        allSportsMatches.some((m) => resolveSportsBetSettlement(p, m) !== null),
    );
    if (!hasSettleableBet || settlingSportsRef.current) return;

    settlingSportsRef.current = true;
    void settleUserPendingSportsBets(firebaseUser.uid, allSportsMatches)
      .then((res) => {
        if (res.settledCount > 0) {
          const map = new Map(res.settledItems.map((it) => [it.playId, it.result]));
          setPlayHistory((prev) =>
            prev.map((p) => {
              const hit = map.get(p.id);
              if (!hit) return p;
              return { ...p, status: hit.status, payout: hit.payout, outcome: hit.outcome };
            }),
          );
          if (res.totalPaid > 0) {
            setProfile((prev) =>
              prev
                ? {
                    ...prev,
                    demoBalance:
                      res.latestBalance !== undefined
                        ? res.latestBalance
                        : prev.demoBalance + res.totalPaid,
                    totalWon:
                      res.latestTotalWon !== undefined
                        ? res.latestTotalWon
                        : prev.totalWon + res.totalPaid,
                  }
                : prev,
            );
            const nowIso = new Date().toISOString();
            setTransactions((prev) => [
              ...res.settledItems
                .filter((it) => it.result.won && it.result.payout > 0)
                .map((it) => ({
                  id: `tx_sw_${it.playId}`,
                  ownerId: firebaseUser.uid,
                  txType: 'game_win' as const,
                  method: 'BTi Sports',
                  amount: it.result.payout,
                  status: 'completed' as const,
                  note: it.result.outcome,
                  createdAtIso: nowIso,
                })),
              ...prev,
            ]);
            showToast(`অভিনন্দন! স্পোর্টস বিজয় +৳${res.totalPaid} আপনার ওয়ালেটে যোগ হয়েছে!`);
          }
        }
      })
      .finally(() => {
        settlingSportsRef.current = false;
      });
  }, [firebaseUser, playHistory, profile?.authSource, showToast, allSportsMatches]);

  const signInWithGoogle = useCallback(
    async (forAdmin = false) => {
      try {
        setCloudStatus('syncing');
        const cred = await signInWithPopup(auth, googleProvider);
        if (forAdmin) {
          if (cred.user.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase()) {
            setAdminModalOpen(true);
            showToast('অ্যাডমিন প্যানেলে স্বাগতম!');
          } else {
            showToast('এই অ্যাকাউন্টটি অ্যাডমিন অনুমোদিত নয়।');
          }
        } else {
          setStage('app');
          showToast('Google অ্যাকাউন্টে সফলভাবে প্রবেশ হয়েছে!');
        }
      } catch (err) {
        setCloudStatus('local');
        const message = err instanceof Error ? err.message : '';
        if (message.includes('popup-closed-by-user')) {
          showToast('সাইন-ইন বাতিল করা হয়েছে।');
        } else {
          showToast('Google সাইন-ইন সম্পন্ন হয়নি। পুনরায় চেষ্টা করুন।');
        }
      }
    },
    [showToast],
  );

  // Real Firebase account registration/login using mobile number so users appear in Admin Panel & Live Chat
  const registerAccount = useCallback(
    async ({
      mode,
      displayName,
      phone,
      password,
      referralCode,
    }: {
      mode: 'register' | 'login';
      displayName: string;
      phone: string;
      password: string;
      referralCode?: string;
    }): Promise<{ ok: boolean; message?: string }> => {
      const cleanName = displayName.trim() || 'নতুন সদস্য';
      const digits = phone.replace(/\D/g, '');
      const synthEmail = `p${digits}@kotipoti.member`;
      const synthPass = `kp!${password}`;
      const ownCode = generateReferralCode(cleanName || digits);

      setCloudStatus('syncing');
      pendingPhoneMetaRef.current = { displayName: cleanName, phone };

      try {
        let user: User | null = null;
        if (mode === 'register') {
          try {
            const cred = await createUserWithEmailAndPassword(auth, synthEmail, synthPass);
            user = cred.user;
            try {
              await updateProfile(user, { displayName: cleanName });
            } catch {
              // ignore profile update error
            }
          } catch (err) {
            const code = (err as { code?: string })?.code ?? '';
            if (code === 'auth/email-already-in-use') {
              pendingPhoneMetaRef.current = null;
              setCloudStatus('local');
              return { ok: false, message: 'এই মোবাইল নম্বর দিয়ে আগেই অ্যাকাউন্ট খোলা হয়েছে — লগইন ট্যাবে যান।' };
            }
            if (code === 'auth/operation-not-allowed' || code === 'auth/configuration-not-found') {
              // Fallback to Firebase Anonymous Auth so Firestore profile still persists for Admin Panel & Live Chat
              const anon = await signInAnonymously(auth);
              user = anon.user;
            } else {
              throw err;
            }
          }
        } else {
          try {
            const cred = await signInWithEmailAndPassword(auth, synthEmail, synthPass);
            user = cred.user;
          } catch (err) {
            const code = (err as { code?: string })?.code ?? '';
            pendingPhoneMetaRef.current = null;
            setCloudStatus('local');
            if (
              code === 'auth/invalid-credential' ||
              code === 'auth/wrong-password' ||
              code === 'auth/user-not-found'
            ) {
              return { ok: false, message: 'ভুল মোবাইল নম্বর অথবা পাসওয়ার্ড।' };
            }
            if (code === 'auth/operation-not-allowed' || code === 'auth/configuration-not-found') {
              return {
                ok: false,
                message: 'মোবাইল পাসওয়ার্ড লগইন এই মুহূর্তে বন্ধ আছে। অনুগ্রহ করে রেজিস্ট্রেশন বা Google লগইন ব্যবহার করুন।',
              };
            }
            return { ok: false, message: 'লগইন সম্পন্ন হয়নি। পুনরায় চেষ্টা করুন।' };
          }
        }

        if (user) {
          const { profile: cp, privateInfo } = await loadOrCreateUserProfile({
            uid: user.uid,
            displayName: cleanName,
            email: null,
            phone,
            referralCode: ownCode,
          });
          if (mode === 'register') {
            await updateProfilePreferences(user.uid, { displayName: cleanName });
            await updatePrivateInfo(user.uid, { phone });
            const cleanRef = referralCode?.trim();
            if (cleanRef && cleanRef.toLowerCase() !== cp.referralCode.toLowerCase()) {
              await createReferralClaim({
                newUserId: user.uid,
                newUserName: cleanName,
                referrerCode: cleanRef,
                bonusAmount: Number(appSettings.referralBonus ?? 0),
              });
            }
          }
          const subs = await loadUserSubcollections(user.uid);
          pendingPhoneMetaRef.current = null;
          setFirebaseUser(user);
          setProfile({
            uid: cp.uid,
            displayName: mode === 'register' ? cleanName : cp.displayName,
            phone: mode === 'register' ? phone : privateInfo.phone || phone,
            boundWalletMethod: privateInfo.boundWalletMethod || undefined,
            boundWalletNumber: privateInfo.boundWalletNumber || undefined,
            boundWallets: parseBoundWallets(
              privateInfo.boundWalletsJson,
              privateInfo.boundWalletMethod,
              privateInfo.boundWalletNumber,
            ),
            cryptoWallet: privateInfo.cryptoWallet || undefined,
            hasTxPin: Boolean(privateInfo.hasTxPin || privateInfo.txPinHash),
            txPinHash: privateInfo.txPinHash || undefined,
            referralCode: cp.referralCode,
            tier: cp.tier,
            demoBalance: Number(cp.demoBalance ?? 0),
            todayEarnings: Number(cp.todayEarnings ?? 0),
            yesterdayEarnings: Number(cp.yesterdayEarnings ?? 0),
            memberCount: Number(cp.memberCount ?? 0),
            eligibleReferrals: Number(cp.eligibleReferrals ?? 0),
            totalWagered: Number(cp.totalWagered ?? 0),
            totalWon: Number(cp.totalWon ?? 0),
            turnoverRequired: Number(cp.turnoverRequired ?? 0),
            turnoverCompleted: Number(cp.turnoverCompleted ?? 0),
            hasUsedFirstDepositBonus: Boolean(cp.hasUsedFirstDepositBonus),
            language: cp.language,
            joinedAtIso: typeof cp.createdAt === 'string' ? cp.createdAt : new Date().toISOString(),
            authSource: 'firebase-phone',
          });
          setFavorites(subs.favorites.map((f) => f.itemId));
          setTransactions(subs.transactions);
          setClaimedRewards(subs.claimedRewards);
          setPlayHistory(subs.playHistory);
          setWalletRequests(subs.walletRequests);
          setCloudStatus('connected');
          setStage('app');
          showToast(mode === 'register' ? 'অ্যাকাউন্ট সফলভাবে তৈরি হয়েছে!' : 'সফলভাবে লগইন হয়েছে!');
          return { ok: true };
        }
      } catch {
        // Offline / Firebase auth provider fallback keeps app usable while notifying clearly
        pendingPhoneMetaRef.current = null;
      }

      if (mode === 'login') {
        setCloudStatus('local');
        return { ok: false, message: 'ক্লাউড সংযোগ পাওয়া যায়নি। Google দিয়ে লগইন করুন অথবা নতুন রেজিস্ট্রেশন করুন।' };
      }

      const cleanProfile: KotipotiProfile = {
        uid: `usr_${ownCode}`,
        displayName: cleanName,
        phone,
        referralCode: ownCode,
        tier: 'Bronze',
        demoBalance: 0,
        todayEarnings: 0,
        yesterdayEarnings: 0,
        memberCount: 0,
        eligibleReferrals: 0,
        totalWagered: 0,
        totalWon: 0,
        turnoverRequired: 0,
        turnoverCompleted: 0,
        hasUsedFirstDepositBonus: false,
        language: 'bn',
        joinedAtIso: new Date().toISOString(),
        authSource: 'local-account',
      };
      setProfile(cleanProfile);
      setFavorites([]);
      setRecentIds([]);
      setTransactions([]);
      setWalletRequests([]);
      setPlayHistory([]);
      setClaimedRewards([]);
      setCloudStatus('local');
      setStage('app');
      showToast('অ্যাকাউন্ট তৈরি হয়েছে (অফলাইন মোড — অ্যাডমিন সিঙ্কের জন্য Google লগইন করুন)');
      return { ok: true };
    },
    [appSettings.referralBonus, showToast],
  );

  const logout = useCallback(async () => {
    try {
      if (firebaseUser) await signOut(auth);
    } catch {
      // ignore
    }
    setProfile(null);
    setFavorites([]);
    setRecentIds([]);
    setTransactions([]);
    setWalletRequests([]);
    setPlayHistory([]);
    setClaimedRewards([]);
    setCloudStatus('local');
    setAdminModalOpen(false);
    setStage('auth');
    showToast('সফলভাবে লগ আউট হয়েছে।');
  }, [firebaseUser, showToast]);

  const toggleFavorite = useCallback(
    async (item: KotipotiModuleItem) => {
      const exists = favorites.includes(item.id);
      setFavorites((prev) => (exists ? prev.filter((id) => id !== item.id) : [item.id, ...prev]));
      showToast(exists ? 'পছন্দ থেকে সরানো হয়েছে' : `${item.titleBn} পছন্দে যুক্ত হয়েছে`);

      if (firebaseUser && profile && profile.authSource !== 'local-account') {
        try {
          await toggleCloudFavorite(
            firebaseUser.uid,
            { itemId: item.id, title: item.titleBn, category: item.category },
            !exists,
          );
        } catch {
          // ignore
        }
      }
    },
    [favorites, firebaseUser, profile, showToast],
  );

  const recordRecent = useCallback((itemId: string) => {
    setRecentIds((prev) => [itemId, ...prev.filter((id) => id !== itemId)].slice(0, 10));
  }, []);

  const setLanguage = useCallback(
    async (lang: LanguageCode) => {
      setProfile((prev) => (prev ? { ...prev, language: lang } : prev));
      showToast(lang === 'bn' ? 'ভাষা: বাংলা' : 'Language: English');
      if (firebaseUser && profile && profile.authSource !== 'local-account') {
        try {
          await updateProfilePreferences(firebaseUser.uid, { language: lang });
        } catch {
          // ignore
        }
      }
    },
    [firebaseUser, profile, showToast],
  );

  const updateDisplayName = useCallback(
    async (name: string) => {
      const clean = name.trim().slice(0, 80);
      if (!clean) return;
      setProfile((prev) => (prev ? { ...prev, displayName: clean } : prev));
      showToast('নাম সফলভাবে আপডেট হয়েছে');
      if (firebaseUser && profile && profile.authSource !== 'local-account') {
        try {
          await updateProfilePreferences(firebaseUser.uid, { displayName: clean });
        } catch {
          // ignore
        }
      }
    },
    [firebaseUser, profile, showToast],
  );

  const updateBoundWallet = useCallback(
    async (method: string, number: string) => {
      const cleanNum = number.trim().slice(0, 32);
      if (!profile) return;
      const existing = parseBoundWallets(
        profile.boundWallets ? serializeBoundWallets(profile.boundWallets) : undefined,
        profile.boundWalletMethod,
        profile.boundWalletNumber,
      );
      const existsAlready = existing.some(
        (w) => w.number === cleanNum && w.method.toLowerCase() === method.toLowerCase(),
      );
      const nextList: BoundWalletItem[] = existsAlready
        ? existing
        : [
            {
              id: `w_${Date.now()}`,
              method,
              number: cleanNum,
              addedAtIso: new Date().toISOString(),
            },
            ...existing,
          ].slice(0, MAX_BOUND_WALLETS);
      const json = serializeBoundWallets(nextList);

      setProfile((prev) =>
        prev
          ? {
              ...prev,
              boundWalletMethod: method,
              boundWalletNumber: cleanNum,
              boundWallets: nextList,
            }
          : prev,
      );
      showToast('ই-ওয়ালেট সফলভাবে সংযুক্ত হয়েছে');
      if (firebaseUser && profile.authSource !== 'local-account') {
        try {
          await updatePrivateInfo(firebaseUser.uid, {
            boundWalletMethod: method,
            boundWalletNumber: cleanNum,
            boundWalletsJson: json,
          });
        } catch {
          // ignore
        }
      }
    },
    [firebaseUser, profile, showToast],
  );

  const addBoundWallet = useCallback(
    async (method: string, number: string): Promise<{ ok: boolean; message: string }> => {
      if (!profile) return { ok: false, message: 'প্রথমে লগইন করুন।' };
      const cleanNum = number.trim().slice(0, 32);
      if (cleanNum.length < 8) {
        return { ok: false, message: 'সঠিক মোবাইল ওয়ালেট নম্বর দিন (কমপক্ষে ৮ সংখ্যা)।' };
      }
      const existing = profile.boundWallets ?? parseBoundWallets(undefined, profile.boundWalletMethod, profile.boundWalletNumber);
      if (existing.length >= MAX_BOUND_WALLETS) {
        return { ok: false, message: `সর্বোচ্চ ${MAX_BOUND_WALLETS}টি ই-ওয়ালেট যুক্ত করা যায়।` };
      }
      if (existing.some((w) => w.number === cleanNum && w.method.toLowerCase() === method.toLowerCase())) {
        return { ok: false, message: 'এই ই-ওয়ালেট নম্বরটি আগেই যুক্ত করা হয়েছে।' };
      }
      const newItem: BoundWalletItem = {
        id: `w_${Date.now()}`,
        method: method.trim().slice(0, 40),
        number: cleanNum,
        addedAtIso: new Date().toISOString(),
      };
      const nextList = [newItem, ...existing].slice(0, MAX_BOUND_WALLETS);
      const json = serializeBoundWallets(nextList);

      setProfile((prev) =>
        prev
          ? {
              ...prev,
              boundWalletMethod: newItem.method,
              boundWalletNumber: newItem.number,
              boundWallets: nextList,
            }
          : prev,
      );
      if (firebaseUser && profile.authSource !== 'local-account') {
        try {
          await updatePrivateInfo(firebaseUser.uid, {
            boundWalletMethod: newItem.method,
            boundWalletNumber: newItem.number,
            boundWalletsJson: json,
          });
        } catch {
          // keep local state
        }
      }
      const msg = `${newItem.method} ই-ওয়ালেট যুক্ত হয়েছে!`;
      showToast(msg);
      return { ok: true, message: msg };
    },
    [firebaseUser, profile, showToast],
  );

  const removeBoundWallet = useCallback(
    async (walletId: string) => {
      if (!profile) return;
      const existing = profile.boundWallets ?? [];
      const nextList = existing.filter((w) => w.id !== walletId);
      const primary = nextList[0];
      const json = serializeBoundWallets(nextList);

      setProfile((prev) =>
        prev
          ? {
              ...prev,
              boundWalletMethod: primary?.method ?? undefined,
              boundWalletNumber: primary?.number ?? undefined,
              boundWallets: nextList,
            }
          : prev,
      );
      if (firebaseUser && profile.authSource !== 'local-account') {
        try {
          await updatePrivateInfo(firebaseUser.uid, {
            boundWalletMethod: primary?.method ?? '',
            boundWalletNumber: primary?.number ?? '',
            boundWalletsJson: json,
          });
        } catch {
          // ignore
        }
      }
      showToast('ই-ওয়ালেট সরানো হয়েছে।');
    },
    [firebaseUser, profile, showToast],
  );

  const setTransactionPin = useCallback(
    async (pin: string): Promise<{ ok: boolean; message: string }> => {
      if (!profile) return { ok: false, message: 'প্রথমে লগইন করুন।' };
      const clean = pin.trim();
      if (!/^\d{4,6}$/.test(clean)) {
        return { ok: false, message: 'লেনদেন পাসওয়ার্ড অবশ্যই ৪ থেকে ৬ সংখ্যার হতে হবে।' };
      }
      const digest = await hashTxPin(clean, profile.uid);
      setProfile((prev) => (prev ? { ...prev, hasTxPin: true, txPinHash: digest } : prev));
      if (firebaseUser && profile.authSource !== 'local-account') {
        try {
          await updatePrivateInfo(firebaseUser.uid, {
            hasTxPin: true,
            txPinHash: digest,
          });
        } catch {
          // keep local state
        }
      }
      const msg = 'লেনদেন পাসওয়ার্ড সেট হয়েছে!';
      showToast(msg);
      return { ok: true, message: msg };
    },
    [firebaseUser, profile, showToast],
  );

  const verifyTransactionPin = useCallback(
    async (pin: string): Promise<boolean> => {
      if (!profile || !profile.txPinHash) return false;
      const digest = await hashTxPin(pin, profile.uid);
      return digest === profile.txPinHash;
    },
    [profile],
  );

  const updateSecurityMeta = useCallback(
    async (patch: { cryptoWallet?: string; hasTxPin?: boolean }) => {
      setProfile((prev) =>
        prev
          ? {
              ...prev,
              ...(patch.cryptoWallet !== undefined ? { cryptoWallet: patch.cryptoWallet.trim() } : {}),
              ...(patch.hasTxPin !== undefined ? { hasTxPin: patch.hasTxPin } : {}),
            }
          : prev,
      );
      if (firebaseUser && profile && profile.authSource !== 'local-account') {
        try {
          await updatePrivateInfo(firebaseUser.uid, patch);
        } catch {
          // ignore
        }
      }
      showToast('নিরাপত্তা তথ্য আপডেট হয়েছে!');
    },
    [firebaseUser, profile, showToast],
  );

  const submitDepositRequest = useCallback(
    async ({
      method,
      amount,
      trxId,
      wantsBonus = false,
    }: {
      method: string;
      amount: number;
      trxId: string;
      wantsBonus?: boolean;
    }) => {
      if (!profile) return { ok: false, message: 'প্রথমে লগইন করুন।' };
      if (amount < appSettings.minDeposit || amount > appSettings.maxDeposit) {
        return {
          ok: false,
          message: `পরিমাণ ৳ ${appSettings.minDeposit} থেকে ৳ ${appSettings.maxDeposit} এর মধ্যে হতে হবে।`,
        };
      }
      if (!trxId.trim() || trxId.trim().length < 4) {
        return { ok: false, message: 'সঠিক TrxID / রেফারেন্স নম্বর দিন।' };
      }

      const calc = calculateBonusAndTurnover({
        depositAmount: amount,
        wantsBonus,
        bonusPercent: appSettings.firstDepositBonusPercent,
        turnoverMultiplier: appSettings.turnoverMultiplier,
        alreadyUsed: profile.hasUsedFirstDepositBonus,
      });

      const now = new Date().toISOString();
      const localReq: CloudWalletRequest = {
        id: `req_${Date.now()}`,
        ownerId: profile.uid,
        ownerName: profile.displayName,
        requestType: 'deposit',
        method,
        trxId: trxId.trim(),
        amount,
        wantsBonus: wantsBonus && !profile.hasUsedFirstDepositBonus && calc.bonusAmount > 0,
        bonusAmount: calc.bonusAmount,
        turnoverAdded: calc.turnoverAdded,
        status: 'pending',
        createdAtIso: now,
        updatedAtIso: now,
      };
      const localTx: CloudTransaction = {
        id: `tx_${Date.now()}`,
        ownerId: profile.uid,
        txType: 'deposit_request',
        method,
        amount,
        status: 'pending',
        note: `ডিপোজিট রিকোয়েস্ট (TrxID: ${trxId.trim()})${calc.bonusAmount > 0 ? ` + বোনাস ৳${calc.bonusAmount}` : ''}`,
        createdAtIso: now,
      };

      setWalletRequests((prev) => [localReq, ...prev]);
      setTransactions((prev) => [localTx, ...prev]);

      if (firebaseUser && profile.authSource !== 'local-account') {
        try {
          const saved = await createWalletRequest({
            ownerId: firebaseUser.uid,
            ownerName: profile.displayName,
            requestType: 'deposit',
            method,
            trxId: trxId.trim(),
            amount,
            wantsBonus: localReq.wantsBonus,
            bonusAmount: calc.bonusAmount,
            turnoverAdded: calc.turnoverAdded,
          });
          setWalletRequests((prev) => [saved, ...prev.filter((r) => r.id !== localReq.id)]);
        } catch {
          // keep local pending copy
        }
      }

      showToast(
        calc.bonusAmount > 0
          ? `ডিপোজিট + ৳${calc.bonusAmount} বোনাস রিকোয়েস্ট জমা হয়েছে!`
          : 'ডিপোজিট রিকোয়েস্ট জমা হয়েছে (অ্যাডমিন অনুমোদন অপেক্ষমাণ)',
      );
      return { ok: true, message: 'রিকোয়েস্ট সফলভাবে জমা হয়েছে।' };
    },
    [profile, appSettings, firebaseUser, showToast],
  );

  const submitWithdrawRequest = useCallback(
    async ({ method, amount, accountNumber }: { method: string; amount: number; accountNumber: string }) => {
      if (!profile) return { ok: false, message: 'প্রথমে লগইন করুন।' };
      const turnover = getTurnoverStatus(profile.turnoverRequired, profile.turnoverCompleted);
      if (!turnover.canWithdraw) {
        return {
          ok: false,
          message: `উত্তোলনের আগে আরও ৳ ${turnover.remaining.toLocaleString('en-IN')} টার্নওভার সম্পন্ন করতে হবে।`,
        };
      }
      if (amount < appSettings.minWithdraw) {
        return { ok: false, message: `সর্বনিম্ন উত্তোলন পরিমাণ ৳ ${appSettings.minWithdraw}` };
      }
      const submitCheck = computeWalletRequestSubmitDelta({
        requestType: 'withdraw',
        amount,
        currentBalance: profile.demoBalance,
      });
      if (!submitCheck.ok) {
        return { ok: false, message: 'পর্যাপ্ত ব্যালেন্স নেই!' };
      }
      if (!accountNumber.trim() || accountNumber.trim().length < 8) {
        return { ok: false, message: 'সঠিক ওয়ালেট নম্বর দিন।' };
      }

      const now = new Date().toISOString();
      const trimmedNumber = accountNumber.trim();
      const localTx: CloudTransaction = {
        id: `tx_w_${Date.now()}`,
        ownerId: profile.uid,
        txType: 'withdraw_request',
        method,
        amount,
        status: 'pending',
        note: `উত্তোলন রিকোয়েস্ট (${trimmedNumber}) — ব্যালেন্স কেটে রাখা হয়েছে`,
        createdAtIso: now,
      };

      if (firebaseUser && profile.authSource !== 'local-account') {
        try {
          const saved = await createWalletRequest({
            ownerId: firebaseUser.uid,
            ownerName: profile.displayName,
            requestType: 'withdraw',
            method,
            accountNumber: trimmedNumber,
            amount,
          });
          const authoritativeBalance = saved.nextBalance ?? submitCheck.nextBalance;
          setProfile((prev) => (prev ? { ...prev, demoBalance: authoritativeBalance } : prev));
          setWalletRequests((prev) => [saved, ...prev]);
          setTransactions((prev) => [localTx, ...prev]);
          showToast('উত্তোলন রিকোয়েস্ট জমা হয়েছে! ব্যালেন্স কেটে রাখা হয়েছে (বাতিল হলে ফেরত পাবেন)।');
          return { ok: true, message: 'উত্তোলন রিকোয়েস্ট জমা হয়েছে।' };
        } catch (err) {
          if (err instanceof Error && err.message === 'INSUFFICIENT_BALANCE') {
            return { ok: false, message: 'পর্যাপ্ত ব্যালেন্স নেই!' };
          }
          return { ok: false, message: 'উত্তোলন রিকোয়েস্ট জমা দিতে সমস্যা হয়েছে। আবার চেষ্টা করুন।' };
        }
      }

      const localReq: CloudWalletRequest = {
        id: `req_w_${Date.now()}`,
        ownerId: profile.uid,
        ownerName: profile.displayName,
        requestType: 'withdraw',
        method,
        accountNumber: trimmedNumber,
        amount,
        status: 'pending',
        createdAtIso: now,
        updatedAtIso: now,
      };
      setProfile((prev) => (prev ? { ...prev, demoBalance: submitCheck.nextBalance } : prev));
      setWalletRequests((prev) => [localReq, ...prev]);
      setTransactions((prev) => [localTx, ...prev]);

      showToast('উত্তোলন রিকোয়েস্ট জমা হয়েছে! ব্যালেন্স কেটে রাখা হয়েছে (বাতিল হলে ফেরত পাবেন)।');
      return { ok: true, message: 'উত্তোলন রিকোয়েস্ট জমা হয়েছে।' };
    },
    [profile, appSettings, firebaseUser, showToast],
  );

  const placeVirtualPlay = useCallback(
    async (params: {
      playId?: string;
      gameId: string;
      gameTitle: string;
      selection: string;
      outcome: string;
      stake: number;
      payout: number;
      status: 'won' | 'lost' | 'pending';
    }) => {
      if (!profile) return { ok: false, message: 'প্রথমে লগইন করুন।' };
      if (params.stake <= 0) return { ok: false, message: 'সঠিক অ্যামাউন্ট নির্বাচন করুন।' };
      if (profile.demoBalance < params.stake) {
        showToast('পর্যাপ্ত ব্যালেন্স নেই! অনুগ্রহ করে ডিপোজিট রিকোয়েস্ট পাঠান।');
        return { ok: false, message: 'পর্যাপ্ত ব্যালেন্স নেই! প্রথমে ব্যালেন্স যোগ করুন।' };
      }

      const playId = params.playId ?? `play_${Date.now()}_${Math.floor(Math.random() * 900 + 100)}`;
      const nextBalance = Math.max(0, profile.demoBalance - params.stake + params.payout);
      const nextWagered = profile.totalWagered + params.stake;
      const nextWon = profile.totalWon + params.payout;
      const nextTurnoverCompleted =
        profile.turnoverRequired > 0
          ? Math.min(profile.turnoverRequired, profile.turnoverCompleted + params.stake)
          : profile.turnoverCompleted;
      const nextTier = computeVipProgress(nextWagered).current.tierLabel;
      const now = new Date().toISOString();

      const localPlay: CloudPlayHistoryItem = {
        id: playId,
        ownerId: profile.uid,
        gameId: params.gameId,
        gameTitle: params.gameTitle,
        selection: params.selection,
        outcome: params.outcome,
        stake: params.stake,
        payout: params.payout,
        status: params.status,
        createdAtIso: now,
      };

      setProfile((prev) =>
        prev
          ? {
              ...prev,
              tier: nextTier,
              demoBalance: nextBalance,
              totalWagered: nextWagered,
              totalWon: nextWon,
              turnoverCompleted: nextTurnoverCompleted,
            }
          : prev,
      );
      setPlayHistory((prev) => [localPlay, ...prev]);

      if (params.payout > 0) {
        setTransactions((prev) => [
          {
            id: `tx_win_${Date.now()}`,
            ownerId: profile.uid,
            txType: 'game_win',
            method: params.gameTitle,
            amount: params.payout,
            status: 'completed',
            note: `${params.gameTitle}: ${params.outcome}`,
            createdAtIso: now,
          },
          ...prev,
        ]);
      }

      if (firebaseUser && profile.authSource !== 'local-account') {
        try {
          await recordCloudPlayRound({
            uid: firebaseUser.uid,
            playId,
            nextBalance,
            nextTotalWagered: nextWagered,
            nextTotalWon: nextWon,
            nextTier,
            nextTurnoverCompleted:
              profile.turnoverRequired > 0 ? nextTurnoverCompleted : undefined,
            ...params,
          });
        } catch {
          // keep UI state responsive
        }
      }

      return { ok: true, nextBalance, playId };
    },
    [profile, firebaseUser, showToast],
  );

  const settleTradingPlay = useCallback(
    async (params: {
      playId: string;
      method: string;
      status: 'won' | 'lost';
      payout: number;
      outcome: string;
    }) => {
      if (!profile) return { ok: false };
      const safePayout = Math.max(0, Math.round(params.payout));
      const now = new Date().toISOString();

      setPlayHistory((prev) =>
        prev.map((item) =>
          item.id === params.playId && item.status === 'pending'
            ? { ...item, status: params.status, payout: safePayout, outcome: params.outcome }
            : item,
        ),
      );

      if (firebaseUser && profile.authSource !== 'local-account') {
        const res = await settleTradingPlayTransaction({
          uid: firebaseUser.uid,
          playId: params.playId,
          status: params.status,
          payout: safePayout,
          outcome: params.outcome,
          method: params.method,
        });
        if (res) {
          setProfile((prev) =>
            prev ? { ...prev, demoBalance: res.nextBalance, totalWon: res.nextTotalWon } : prev,
          );
          if (safePayout > 0) {
            setTransactions((prev) => [
              {
                id: `tx_tr_${params.playId}`,
                ownerId: profile.uid,
                txType: 'game_win',
                method: params.method,
                amount: safePayout,
                status: 'completed',
                note: `${params.method}: ${params.outcome}`,
                createdAtIso: now,
              },
              ...prev.filter((tx) => tx.id !== `tx_tr_${params.playId}`),
            ]);
          }
          return { ok: true, nextBalance: res.nextBalance };
        }
      }

      // Local-account fallback or immediate UI credit if cloud doc wasn't yet synced
      let nextBal: number | undefined;
      if (safePayout > 0) {
        setProfile((prev) => {
          if (!prev) return prev;
          nextBal = Math.max(0, prev.demoBalance + safePayout);
          return { ...prev, demoBalance: nextBal, totalWon: prev.totalWon + safePayout };
        });
        setTransactions((prev) => [
          {
            id: `tx_tr_${params.playId}`,
            ownerId: profile.uid,
            txType: 'game_win',
            method: params.method,
            amount: safePayout,
            status: 'completed',
            note: `${params.method}: ${params.outcome}`,
            createdAtIso: now,
          },
          ...prev.filter((tx) => tx.id !== `tx_tr_${params.playId}`),
        ]);
      }

      return { ok: true, nextBalance: nextBal };
    },
    [profile, firebaseUser],
  );

  const refreshBalance = useCallback(async () => {
    const [freshSettings, freshBanners] = await Promise.all([
      loadAppSettings(),
      loadBanners(),
    ]);
    setAppSettings(freshSettings);
    if (freshBanners.length > 0) setBanners(freshBanners);
    if (firebaseUser && profile && profile.authSource !== 'local-account') {
      try {
        const { profile: cp } = await loadOrCreateUserProfile({
          uid: firebaseUser.uid,
          displayName: profile.displayName,
          email: firebaseUser.email,
          referralCode: profile.referralCode,
        });
        const subs = await loadUserSubcollections(firebaseUser.uid);
        setProfile((prev) =>
          prev
            ? {
                ...prev,
                demoBalance: cp.demoBalance,
                tier: cp.tier,
                turnoverRequired: cp.turnoverRequired,
                turnoverCompleted: cp.turnoverCompleted,
                hasUsedFirstDepositBonus: cp.hasUsedFirstDepositBonus,
              }
            : prev,
        );
        setTransactions(subs.transactions);
        setWalletRequests(subs.walletRequests);
        setPlayHistory(subs.playHistory);
        showToast('ব্যালেন্স ও রেকর্ড আপডেট হয়েছে');
        return;
      } catch {
        // fallback toast below
      }
    }
    showToast('ব্যালেন্স রিফ্রেশ হয়েছে');
  }, [firebaseUser, profile, showToast]);

  // Admin methods
  const adminRefresh = useCallback(async () => {
    setAdminLoading(true);
    try {
      const [freshSettings, freshMatches, freshBanners, freshTours, freshWinners] = await Promise.all([
        loadAppSettings(),
        loadSportsMatches(),
        loadBanners(),
        loadFfTournaments(),
        loadLatestWinners(),
      ]);
      setAppSettings(freshSettings);
      if (freshMatches.length > 0 || isAdmin) setSportsMatches(freshMatches);
      if (freshBanners.length > 0) setBanners(freshBanners);
      if (freshTours.length > 0) setFfTournaments(freshTours);
      setLatestWinners(freshWinners);
      if (isAdmin) {
        const [users, reqs, refs, codes, fbs, ffRegs] = await Promise.all([
          adminListAllUsers(),
          adminListAllWalletRequests(),
          adminListReferralClaims(),
          adminListGiftCodes(),
          adminListFeedbacks(),
          adminListAllFfRegistrations(),
        ]);
        setAdminUsers(users);
        setAdminRequests(reqs);
        setAdminReferralClaims(refs);
        setGiftCodes(codes);
        setFeedbacks(fbs);
        setAdminFfRegistrations(ffRegs);
      } else {
        setAdminRequests(walletRequests);
        setAdminUsers(
          profile
            ? [
                {
                  uid: profile.uid,
                  displayName: profile.displayName,
                  referralCode: profile.referralCode,
                  tier: profile.tier,
                  demoBalance: profile.demoBalance,
                  todayEarnings: profile.todayEarnings,
                  yesterdayEarnings: profile.yesterdayEarnings,
                  memberCount: profile.memberCount,
                  eligibleReferrals: profile.eligibleReferrals,
                  totalWagered: profile.totalWagered,
                  totalWon: profile.totalWon,
                  turnoverRequired: profile.turnoverRequired,
                  turnoverCompleted: profile.turnoverCompleted,
                  hasUsedFirstDepositBonus: profile.hasUsedFirstDepositBonus,
                  language: profile.language,
                  phone: profile.phone,
                  email: profile.email,
                  createdAt: profile.joinedAtIso,
                },
              ]
            : [],
        );
      }
    } catch {
      showToast('অ্যাডমিন ডেটা লোড করতে সমস্যা হয়েছে।');
    } finally {
      setAdminLoading(false);
    }
  }, [isAdmin, profile, walletRequests, showToast]);

  const adminSaveSettings = useCallback(
    async (next: CloudAppSettings) => {
      setAppSettings(next);
      if (isAdmin) {
        await saveAppSettings(next);
        showToast('সেটিংস Firestore-এ সফলভাবে সংরক্ষণ হয়েছে!');
      } else {
        showToast('লোকাল প্রিভিউ আপডেট হয়েছে (সবার জন্য সেভ করতে Admin Google সাইন-ইন করুন)');
      }
    },
    [isAdmin, showToast],
  );

  const adminSaveBanner = useCallback(
    async (banner: CloudBanner) => {
      setBanners((prev) => {
        const idx = prev.findIndex((b) => b.id === banner.id);
        const next = idx >= 0 ? prev.map((b) => (b.id === banner.id ? banner : b)) : [...prev, banner];
        return next.sort((a, b) => a.sortOrder - b.sortOrder);
      });
      if (isAdmin) {
        await cloudAdminSaveBanner(banner);
        showToast('ব্যানার Firestore-এ সংরক্ষণ হয়েছে!');
      } else {
        showToast('ব্যানার লোকাল প্রিভিউতে সেভ হয়েছে।');
      }
    },
    [isAdmin, showToast],
  );

  const adminDeleteBanner = useCallback(
    async (bannerId: string) => {
      setBanners((prev) => prev.filter((b) => b.id !== bannerId));
      if (isAdmin) {
        await cloudAdminDeleteBanner(bannerId);
        showToast('ব্যানার মুছে ফেলা হয়েছে।');
      } else {
        showToast('ব্যানার লোকাল তালিকা থেকে মুছে ফেলা হয়েছে।');
      }
    },
    [isAdmin, showToast],
  );

  const adminSeedDefaultBanners = useCallback(async () => {
    setBanners(DEFAULT_BANNERS);
    if (isAdmin) {
      await Promise.all(DEFAULT_BANNERS.map((b) => cloudAdminSaveBanner(b)));
      showToast('৫টি ডিফল্ট কোটিপতি ব্যানার Firestore-এ যুক্ত হয়েছে!');
    } else {
      showToast('৫টি ডিফল্ট ব্যানার লোড হয়েছে।');
    }
  }, [isAdmin, showToast]);

  const adminReviewRequest = useCallback(
    async (req: CloudWalletRequest, decision: 'approved' | 'rejected', note?: string) => {
      if (isAdmin) {
        const res = await adminReviewWalletRequest({ request: req, decision, adminNote: note });
        await adminRefresh();
        if (profile && req.ownerId === profile.uid) {
          await refreshBalance();
        }
        if (!res.applied) {
          showToast('এই রিকোয়েস্টটি আগেই প্রসেস করা হয়েছে।');
        } else if (res.refunded) {
          showToast(`উত্তোলন বাতিল — ৳${res.amount} ইউজারের ব্যালেন্সে ফেরত হয়েছে!`);
        } else if (decision === 'approved') {
          showToast('রিকোয়েস্ট অনুমোদিত হয়েছে!');
        } else {
          showToast('রিকোয়েস্ট বাতিল করা হয়েছে।');
        }
      } else {
        showToast('রিকোয়েস্ট অনুমোদনের জন্য Admin Google সাইন-ইন প্রয়োজন।');
      }
    },
    [isAdmin, adminRefresh, profile, refreshBalance, showToast],
  );

  const adminReviewReferral = useCallback(
    async (claim: CloudReferralClaim, decision: 'approved' | 'rejected') => {
      if (!isAdmin) {
        showToast('রেফারেল অনুমোদনের জন্য Admin Google সাইন-ইন প্রয়োজন।');
        return;
      }
      const ok = await adminReviewReferralClaim({ claim, decision });
      await adminRefresh();
      if (decision === 'approved') {
        showToast(ok ? 'রেফারেল বোনাস সফলভাবে যোগ হয়েছে!' : 'রেফারেল কোডের মালিক পাওয়া যায়নি।');
      } else {
        showToast('রেফারেল ক্লেইম বাতিল করা হয়েছে।');
      }
    },
    [isAdmin, adminRefresh, showToast],
  );

  const adminAdjustBalance = useCallback(
    async (uid: string, nextBalance: number, note: string) => {
      if (isAdmin) {
        await adminAdjustUserBalance({ uid, nextBalance, note });
        await adminRefresh();
        if (profile && uid === profile.uid) {
          setProfile((prev) => (prev ? { ...prev, demoBalance: nextBalance } : prev));
        }
        showToast('ইউজারের ব্যালেন্স আপডেট হয়েছে!');
      } else {
        showToast('ব্যালেন্স পরিবর্তনের জন্য Admin Google সাইন-ইন প্রয়োজন।');
      }
    },
    [isAdmin, adminRefresh, profile, showToast],
  );

  const adminResetUserTurnover = useCallback(
    async (uid: string) => {
      if (!isAdmin) {
        showToast('টার্নওভার রিসেটের জন্য Admin Google সাইন-ইন প্রয়োজন।');
        return;
      }
      await cloudAdminResetUserTurnover(uid);
      await adminRefresh();
      if (profile && uid === profile.uid) {
        setProfile((prev) =>
          prev ? { ...prev, turnoverRequired: 0, turnoverCompleted: 0 } : prev,
        );
      }
      showToast('ইউজারের টার্নওভার রিসেট করা হয়েছে!');
    },
    [isAdmin, adminRefresh, profile, showToast],
  );

  const adminCreateMatch = useCallback(
    async (input: {
      sport: SportsType;
      league: string;
      homeTeam: string;
      awayTeam: string;
      kickoffText: string;
      liveScore?: string;
      note?: string;
      marketsJson?: string;
      homeMultiplier: number;
      drawMultiplier: number;
      awayMultiplier: number;
    }) => {
      if (isAdmin) {
        const created = await adminCreateSportsMatch(input);
        setSportsMatches((prev) => [created, ...prev]);
        showToast('নতুন ম্যাচ Firestore-এ যোগ হয়েছে!');
      } else {
        const now = new Date().toISOString();
        const local: CloudSportsMatch = {
          id: `m_loc_${Date.now()}`,
          ...input,
          liveScore: input.liveScore ?? '',
          note: input.note ?? '',
          marketsJson: input.marketsJson ?? '',
          status: 'open',
          winner: '',
          createdAtIso: now,
          updatedAtIso: now,
        };
        setSportsMatches((prev) => [local, ...prev]);
        showToast('ম্যাচ লোকাল প্রিভিউতে যোগ হয়েছে (সবার জন্য সেভ করতে Admin সাইন-ইন করুন)');
      }
    },
    [isAdmin, showToast],
  );

  const adminUpdateMatch = useCallback(
    async (
      match: CloudSportsMatch,
      patch: Partial<
        Pick<
          CloudSportsMatch,
          | 'league'
          | 'kickoffText'
          | 'liveScore'
          | 'note'
          | 'marketsJson'
          | 'homeMultiplier'
          | 'drawMultiplier'
          | 'awayMultiplier'
          | 'status'
          | 'winner'
        >
      >,
    ) => {
      const updatedMatch: CloudSportsMatch = {
        ...match,
        ...patch,
        updatedAtIso: new Date().toISOString(),
      };
      setSportsMatches((prev) =>
        prev.map((m) => (m.id === match.id ? updatedMatch : m)),
      );
      if (isAdmin) {
        await adminUpdateSportsMatch(match, patch);
        // If custom markets contain a declared winnerOptionId, settle all users' matching bets immediately
        if (patch.marketsJson && patch.marketsJson.includes('winnerOptionId')) {
          const summary = await adminSettleAllUsersForMatch(updatedMatch);
          if (summary.settledCount > 0) {
            showToast(
              `মার্কেট ফলাফল আপডেট! ${summary.settledCount}টি বেট নিষ্পত্তি হয়েছে (${summary.usersPaid} জনকে +৳${summary.totalPaid})।`,
            );
            return;
          }
        }
        showToast('ম্যাচ তথ্য ও মার্কেট আপডেট হয়েছে!');
      } else {
        showToast('লোকাল ম্যাচ তথ্য আপডেট হয়েছে।');
      }
    },
    [isAdmin, showToast],
  );

  const adminSettleMatch = useCallback(
    async (match: CloudSportsMatch, winner: 'home' | 'draw' | 'away') => {
      const settledMatch: CloudSportsMatch = {
        ...match,
        status: 'settled',
        winner,
        updatedAtIso: new Date().toISOString(),
      };
      setSportsMatches((prev) =>
        prev.map((m) => (m.id === match.id ? settledMatch : m)),
      );

      const winLabel = winner === 'home' ? match.homeTeam : winner === 'away' ? match.awayTeam : 'ড্র';

      if (isAdmin) {
        await adminUpdateSportsMatch(match, { status: 'settled', winner });
        const summary = await adminSettleAllUsersForMatch(settledMatch);
        // Also refresh admin's own view immediately
        if (firebaseUser) {
          try {
            const sub = await loadUserSubcollections(firebaseUser.uid);
            setPlayHistory(sub.playHistory);
            setTransactions(sub.transactions);
            const { profile: fresh } = await loadOrCreateUserProfile({
              uid: firebaseUser.uid,
              displayName: profile?.displayName ?? 'কোটিপতি সদস্য',
              email: profile?.email ?? null,
              phone: profile?.phone ?? null,
              referralCode: profile?.referralCode ?? 'KTP001',
            });
            setProfile((prev) =>
              prev ? { ...prev, demoBalance: fresh.demoBalance, totalWon: fresh.totalWon } : prev,
            );
          } catch {
            // Live owner settlement effect will also handle sync
          }
        }
        showToast(
          summary.wonCount > 0
            ? `ফলাফল ঘোষণা: ${winLabel}! ${summary.usersPaid} জন বিজয়ীকে মোট +৳${summary.totalPaid} প্রদান করা হয়েছে।`
            : summary.settledCount > 0
              ? `ফলাফল ঘোষণা: ${winLabel}! ${summary.settledCount}টি বেট নিষ্পত্তি হয়েছে।`
              : `ম্যাচের ফলাফল ঘোষণা করা হয়েছে (${winLabel})!`,
        );
        return;
      }

      // Local-preview fallback when not signed in as Firebase Admin
      const winMult =
        winner === 'home' ? match.homeMultiplier : winner === 'away' ? match.awayMultiplier : match.drawMultiplier;
      let totalCredit = 0;
      setPlayHistory((prev) =>
        prev.map((p) => {
          if (p.gameId !== 'sports-pick' || p.status !== 'pending') return p;
          const needle = `${match.homeTeam} vs ${match.awayTeam}`.toLowerCase();
          if (!p.selection.toLowerCase().includes(needle)) return p;
          const selLower = p.selection.toLowerCase();
          const matchedSide =
            selLower.includes(`(${winLabel.toLowerCase()}`) ||
            (winner === 'draw' && selLower.includes('(draw'));
          if (matchedSide) {
            const multMatch = p.selection.match(/[·•|-]\s*(\d+(?:\.\d+)?)x?\)\s*$/i);
            const usedMult = multMatch ? Math.max(1.01, Number(multMatch[1])) : Math.max(1.01, winMult);
            const payout = Math.round(p.stake * usedMult);
            totalCredit += payout;
            return { ...p, payout, status: 'won', outcome: `বিজয়ী: ${winLabel} (+৳${payout})` };
          }
          return { ...p, payout: 0, status: 'lost', outcome: `ফলাফল: ${winLabel} (পরাজিত)` };
        }),
      );
      if (totalCredit > 0) {
        setProfile((prev) =>
          prev ? { ...prev, demoBalance: prev.demoBalance + totalCredit, totalWon: prev.totalWon + totalCredit } : prev,
        );
      }
      showToast(
        totalCredit > 0
          ? `ফলাফল ঘোষণা: ${winLabel} (+৳${totalCredit} ক্রেডিট)`
          : `ম্যাচের ফলাফল ঘোষণা করা হয়েছে (${winLabel})!`,
      );
    },
    [firebaseUser, isAdmin, profile?.displayName, profile?.email, profile?.phone, profile?.referralCode, showToast],
  );

  const adminDeleteMatch = useCallback(
    async (matchId: string) => {
      setSportsMatches((prev) => prev.filter((m) => m.id !== matchId));
      if (isAdmin) {
        await adminDeleteSportsMatch(matchId);
        showToast('ম্যাচ মুছে ফেলা হয়েছে।');
      } else {
        showToast('ম্যাচ লোকাল তালিকা থেকে মুছে ফেলা হয়েছে।');
      }
    },
    [isAdmin, showToast],
  );

  const claimGiftCode = useCallback(
    async (rawCode: string): Promise<{ ok: boolean; amount?: number; message: string }> => {
      if (!profile) return { ok: false, message: 'প্রথমে লগইন করুন।' };
      const cleanId = normalizeGiftCodeId(rawCode);
      if (cleanId.length < 3) return { ok: false, message: 'সঠিক গিফট কোড লিখুন।' };
      if (claimedRewards.some((r) => r.rewardId === `gift_${cleanId}`)) {
        return { ok: false, message: 'আপনি এই গিফট কোডটি আগেই ব্যবহার করেছেন।' };
      }

      if (firebaseUser && profile.authSource !== 'local-account') {
        try {
          const res = await redeemCloudGiftCode({
            uid: firebaseUser.uid,
            code: cleanId,
            currentBalance: profile.demoBalance,
          });
          if (res.ok && res.amount) {
            const now = new Date().toISOString();
            setProfile((prev) =>
              prev ? { ...prev, demoBalance: prev.demoBalance + res.amount! } : prev,
            );
            setClaimedRewards((prev) => [
              { rewardId: `gift_${cleanId}`, title: `গিফট কোড: ${cleanId}`, amount: res.amount!, createdAtIso: now },
              ...prev,
            ]);
            setTransactions((prev) => [
              {
                id: `tx_gift_${Date.now()}`,
                ownerId: profile.uid,
                txType: 'bonus_claim',
                method: 'Gift Code',
                amount: res.amount!,
                status: 'completed',
                note: `গিফট কোড রিডিম: ${cleanId}`,
                createdAtIso: now,
              },
              ...prev,
            ]);
          }
          showToast(res.message);
          return res;
        } catch {
          return { ok: false, message: 'গিফট কোড যাচাই করা যায়নি। পুনরায় চেষ্টা করুন।' };
        }
      }

      // Local fallback matching codes created locally in Admin preview
      const localMatch = giftCodes.find((g) => g.code === cleanId);
      if (!localMatch || !localMatch.active || localMatch.usedCount >= localMatch.maxClaims) {
        return { ok: false, message: 'গিফট কোডটি সঠিক নয় বা মেয়াদ শেষ।' };
      }
      const now = new Date().toISOString();
      setGiftCodes((prev) =>
        prev.map((g) => (g.code === cleanId ? { ...g, usedCount: g.usedCount + 1 } : g)),
      );
      setProfile((prev) =>
        prev ? { ...prev, demoBalance: prev.demoBalance + localMatch.amount } : prev,
      );
      setClaimedRewards((prev) => [
        { rewardId: `gift_${cleanId}`, title: `গিফট কোড: ${cleanId}`, amount: localMatch.amount, createdAtIso: now },
        ...prev,
      ]);
      const msg = `অভিনন্দন! ৳ ${localMatch.amount} বোনাস যুক্ত হয়েছে।`;
      showToast(msg);
      return { ok: true, amount: localMatch.amount, message: msg };
    },
    [profile, firebaseUser, claimedRewards, giftCodes, showToast],
  );

  const claimVipLevelReward = useCallback(
    async (level: number): Promise<{ ok: boolean; message: string }> => {
      if (!profile) return { ok: false, message: 'প্রথমে লগইন করুন।' };
      const tier = VIP_TIERS.find((t) => t.level === level);
      if (!tier || tier.levelUpBonus <= 0) {
        return { ok: false, message: 'এই লেভেলে কোনো পুরস্কার নেই।' };
      }
      const rewardId = `vip_lvl_${level}`;
      if (claimedRewards.some((r) => r.rewardId === rewardId)) {
        return { ok: false, message: 'এই লেভেলের পুরস্কার আগেই নেওয়া হয়েছে।' };
      }
      if (profile.totalWagered < tier.expRequired) {
        return { ok: false, message: `VIP${level} আনলক করতে আরও খেলা প্রয়োজন।` };
      }

      const now = new Date().toISOString();
      const amount = tier.levelUpBonus;
      setProfile((prev) =>
        prev ? { ...prev, demoBalance: prev.demoBalance + amount, tier: tier.tierLabel } : prev,
      );
      setClaimedRewards((prev) => [
        { rewardId, title: `VIP${level} লেভেল আপ পুরস্কার`, amount, createdAtIso: now },
        ...prev,
      ]);
      setTransactions((prev) => [
        {
          id: `tx_vip_${Date.now()}`,
          ownerId: profile.uid,
          txType: 'reward_claim',
          method: `VIP${level}`,
          amount,
          status: 'completed',
          note: `VIP${level} লেভেল আপ বোনাস`,
          createdAtIso: now,
        },
        ...prev,
      ]);

      if (firebaseUser && profile.authSource !== 'local-account') {
        try {
          await claimCloudVipReward({
            uid: firebaseUser.uid,
            level,
            amount,
            currentBalance: profile.demoBalance,
            nextTier: tier.tierLabel,
          });
        } catch {
          // keep responsive state
        }
      }

      const msg = `VIP${level} পুরস্কার ৳ ${amount} যুক্ত হয়েছে!`;
      showToast(msg);
      return { ok: true, message: msg };
    },
    [profile, firebaseUser, claimedRewards, showToast],
  );

  const claimMonthlyRewardDay = useCallback(
    async (dayState: RewardDayState): Promise<{ ok: boolean; message: string }> => {
      if (!profile) return { ok: false, message: 'প্রথমে লগইন করুন।' };
      if (dayState.status !== 'claimable') {
        return { ok: false, message: `এই পুরস্কার ${dayState.targetDateDisplay} তারিখে দাবি করা যাবে।` };
      }
      if (claimedRewards.some((r) => r.rewardId === dayState.rewardId)) {
        return { ok: false, message: 'এই মাসের এই তারিখের পুরস্কার আগেই নেওয়া হয়েছে।' };
      }
      const now = new Date().toISOString();
      const amount = dayState.amount;
      const title = dayState.labelBn;
      setProfile((prev) => (prev ? { ...prev, demoBalance: prev.demoBalance + amount } : prev));
      setClaimedRewards((prev) => [
        { rewardId: dayState.rewardId, title, amount, createdAtIso: now },
        ...prev,
      ]);
      setTransactions((prev) => [
        {
          id: `tx_rd_${Date.now()}`,
          ownerId: profile.uid,
          txType: 'reward_claim',
          method: 'Reward Day',
          amount,
          status: 'completed',
          note: title,
          createdAtIso: now,
        },
        ...prev,
      ]);
      if (firebaseUser && profile.authSource !== 'local-account') {
        try {
          await claimCloudMonthlyReward({
            uid: firebaseUser.uid,
            rewardId: dayState.rewardId,
            title,
            amount,
            currentBalance: profile.demoBalance,
          });
        } catch {
          // keep local state responsive
        }
      }
      const msg = `${title} বোনাস ৳ ${amount} যুক্ত হয়েছে!`;
      showToast(msg);
      return { ok: true, message: msg };
    },
    [profile, firebaseUser, claimedRewards, showToast],
  );

  const claimReferralMilestone = useCallback(
    async (milestone: ReferralMilestone): Promise<{ ok: boolean; message: string }> => {
      if (!profile) return { ok: false, message: 'প্রথমে লগইন করুন।' };
      const eligible = profile.eligibleReferrals ?? 0;
      if (eligible < milestone.required) {
        return {
          ok: false,
          message: `এই বোনাস নিতে আরও ${milestone.required - eligible} জন যোগ্য বন্ধু আমন্ত্রণ করুন।`,
        };
      }
      if (claimedRewards.some((r) => r.rewardId === milestone.rewardId)) {
        return { ok: false, message: 'এই কমিশন বোনাসটি আগেই নেওয়া হয়েছে।' };
      }
      const now = new Date().toISOString();
      const amount = milestone.amount;
      const title = `রেফারেল কমিশন বোনাস (${milestone.required} জন আমন্ত্রণ)`;
      setProfile((prev) =>
        prev
          ? {
              ...prev,
              demoBalance: prev.demoBalance + amount,
              todayEarnings: prev.todayEarnings + amount,
            }
          : prev,
      );
      setClaimedRewards((prev) => [
        { rewardId: milestone.rewardId, title, amount, createdAtIso: now },
        ...prev,
      ]);
      setTransactions((prev) => [
        {
          id: `tx_refm_${Date.now()}`,
          ownerId: profile.uid,
          txType: 'reward_claim',
          method: 'রেফারেল কমিশন',
          amount,
          status: 'completed',
          note: title,
          createdAtIso: now,
        },
        ...prev,
      ]);
      if (firebaseUser && profile.authSource !== 'local-account') {
        try {
          await claimCloudMonthlyReward({
            uid: firebaseUser.uid,
            rewardId: milestone.rewardId,
            title,
            amount,
            currentBalance: profile.demoBalance,
          });
        } catch {
          // keep local state responsive
        }
      }
      const msg = `${milestone.required} জন আমন্ত্রণের কমিশন বোনাস ৳ ${amount} যুক্ত হয়েছে!`;
      showToast(msg);
      return { ok: true, message: msg };
    },
    [profile, firebaseUser, claimedRewards, showToast],
  );

  const registerFreeFire = useCallback(
    async ({
      tournament,
      ffUid,
      ffIgn,
    }: {
      tournament: CloudFfTournament;
      ffUid: string;
      ffIgn: string;
    }): Promise<{ ok: boolean; message: string }> => {
      if (!profile) return { ok: false, message: 'প্রথমে লগইন করুন।' };
      if (!ffUid.trim() || ffUid.trim().length < 5) {
        return { ok: false, message: 'সঠিক Free Fire UID দিন (কমপক্ষে ৫ সংখ্যা)।' };
      }
      if (!ffIgn.trim() || ffIgn.trim().length < 2) {
        return { ok: false, message: 'সঠিক ইন-গেম নাম (IGN) দিন।' };
      }
      if (ffRegistrations.some((r) => r.tournamentId === tournament.id)) {
        return { ok: false, message: 'আপনি এই টুর্নামেন্টে আগেই রেজিস্ট্রেশন করেছেন।' };
      }
      if (tournament.joinedCount >= tournament.maxSlots) {
        return { ok: false, message: 'স্লট পূর্ণ হয়ে গেছে।' };
      }
      if (tournament.entryFee > 0 && profile.demoBalance < tournament.entryFee) {
        return { ok: false, message: `এন্ট্রি ফি ৳ ${tournament.entryFee} — পর্যাপ্ত ব্যালেন্স নেই।` };
      }

      const now = new Date().toISOString();
      const newReg: CloudFfRegistration = {
        id: `${tournament.id}_${profile.uid}`,
        ownerId: profile.uid,
        ownerName: profile.displayName,
        tournamentId: tournament.id,
        ffUid: ffUid.trim(),
        ffIgn: ffIgn.trim(),
        createdAtIso: now,
      };
      setFfRegistrations((prev) => [newReg, ...prev]);
      setFfTournaments((prev) =>
        prev.map((t) => (t.id === tournament.id ? { ...t, joinedCount: t.joinedCount + 1 } : t)),
      );
      if (tournament.entryFee > 0) {
        setProfile((prev) =>
          prev ? { ...prev, demoBalance: Math.max(0, prev.demoBalance - tournament.entryFee) } : prev,
        );
      }

      if (firebaseUser && profile.authSource !== 'local-account') {
        try {
          await registerFfTournament({
            uid: firebaseUser.uid,
            ownerName: profile.displayName,
            tournament,
            ffUid,
            ffIgn,
          });
        } catch {
          // keep local registration visible
        }
      }

      const msg = 'টুর্নামেন্টে সফলভাবে রেজিস্ট্রেশন হয়েছে!';
      showToast(msg);
      return { ok: true, message: msg };
    },
    [profile, firebaseUser, ffRegistrations, showToast],
  );

  const adminSaveGiftCode = useCallback(
    async (params: {
      code: string;
      amount: number;
      maxClaims: number;
      active: boolean;
      note?: string;
    }) => {
      const cleanId = normalizeGiftCodeId(params.code);
      if (cleanId.length < 3) {
        showToast('কোড কমপক্ষে ৩ অক্ষরের হতে হবে।');
        return;
      }
      if (isAdmin) {
        const saved = await cloudAdminSaveGiftCode(params);
        if (saved) {
          setGiftCodes((prev) => {
            const exists = prev.some((g) => g.id === saved.id);
            return exists ? prev.map((g) => (g.id === saved.id ? saved : g)) : [saved, ...prev];
          });
          showToast('গিফট কোড Firestore-এ সংরক্ষণ হয়েছে!');
        }
      } else {
        const local: CloudGiftCode = {
          id: cleanId,
          code: cleanId,
          amount: Math.max(1, Math.round(params.amount)),
          maxClaims: Math.max(1, Math.round(params.maxClaims)),
          usedCount: 0,
          active: params.active,
          note: params.note,
          createdAtIso: new Date().toISOString(),
        };
        setGiftCodes((prev) => {
          const exists = prev.some((g) => g.id === cleanId);
          return exists ? prev.map((g) => (g.id === cleanId ? { ...local, usedCount: g.usedCount } : g)) : [local, ...prev];
        });
        showToast('গিফট কোড লোকাল প্রিভিউতে যোগ হয়েছে।');
      }
    },
    [isAdmin, showToast],
  );

  const adminDeleteGiftCode = useCallback(
    async (codeId: string) => {
      setGiftCodes((prev) => prev.filter((g) => g.id !== codeId));
      if (isAdmin) {
        await cloudAdminDeleteGiftCode(codeId);
        showToast('গিফট কোড মুছে ফেলা হয়েছে।');
      } else {
        showToast('গিফট কোড লোকাল তালিকা থেকে মুছে ফেলা হয়েছে।');
      }
    },
    [isAdmin, showToast],
  );

  const adminSaveTournament = useCallback(
    async (t: Omit<CloudFfTournament, 'createdAtIso'>) => {
      const withTime: CloudFfTournament = { ...t, createdAtIso: new Date().toISOString() };
      setFfTournaments((prev) => {
        const exists = prev.some((x) => x.id === t.id);
        return exists ? prev.map((x) => (x.id === t.id ? withTime : x)) : [withTime, ...prev];
      });
      if (isAdmin) {
        await cloudAdminSaveFfTournament(t);
        showToast('টুর্নামেন্ট Firestore-এ সংরক্ষণ হয়েছে!');
      } else {
        showToast('টুর্নামেন্ট লোকাল প্রিভিউতে সেভ হয়েছে।');
      }
    },
    [isAdmin, showToast],
  );

  const adminDeleteTournament = useCallback(
    async (tourId: string) => {
      setFfTournaments((prev) => prev.filter((t) => t.id !== tourId));
      if (isAdmin) {
        await cloudAdminDeleteFfTournament(tourId);
        showToast('টুর্নামেন্ট মুছে ফেলা হয়েছে।');
      } else {
        showToast('টুর্নামেন্ট তালিকা থেকে মুছে ফেলা হয়েছে।');
      }
    },
    [isAdmin, showToast],
  );

  const submitFeedback = useCallback(
    async (params: {
      category: string;
      message: string;
      attachmentName?: string;
    }): Promise<{ ok: boolean; message: string }> => {
      if (!profile) return { ok: false, message: 'প্রথমে লগইন করুন।' };
      const cleanMsg = params.message.trim().slice(0, 500);
      if (cleanMsg.length < 5) {
        return { ok: false, message: 'অনুগ্রহ করে কমপক্ষে ৫ অক্ষরের বিস্তারিত লিখুন।' };
      }
      const localItem: CloudFeedback = {
        id: `fb_loc_${Date.now()}`,
        ownerId: profile.uid,
        ownerName: profile.displayName,
        category: params.category.slice(0, 60),
        message: cleanMsg,
        attachmentName: params.attachmentName,
        status: 'pending',
        createdAtIso: new Date().toISOString(),
      };
      if (firebaseUser && profile.authSource !== 'local-account') {
        try {
          const saved = await submitCloudFeedback({
            ownerId: firebaseUser.uid,
            ownerName: profile.displayName,
            category: params.category,
            message: cleanMsg,
            attachmentName: params.attachmentName,
          });
          setFeedbacks((prev) => [saved, ...prev]);
        } catch {
          setFeedbacks((prev) => [localItem, ...prev]);
        }
      } else {
        setFeedbacks((prev) => [localItem, ...prev]);
      }
      showToast('আপনার অভিযোগ/পরামর্শ সফলভাবে জমা হয়েছে!');
      return { ok: true, message: 'ধন্যবাদ! আপনার বার্তা অ্যাডমিন প্যানেলে পাঠানো হয়েছে।' };
    },
    [profile, firebaseUser, showToast],
  );

  const adminAwardTournamentWinner = useCallback(
    async (params: {
      tournament: CloudFfTournament;
      winnerUid: string;
      winnerIgn: string;
      prizeAmount: number;
    }) => {
      const safePrize = Math.max(0, Math.round(params.prizeAmount));
      setFfTournaments((prev) =>
        prev.map((t) =>
          t.id === params.tournament.id
            ? {
                ...t,
                status: 'completed',
                winnerUid: params.winnerUid,
                winnerIgn: params.winnerIgn,
                winnerPrize: safePrize,
              }
            : t,
        ),
      );
      if (isAdmin) {
        await adminAwardFfWinner({
          tournament: params.tournament,
          winnerUid: params.winnerUid,
          winnerIgn: params.winnerIgn,
          prizeAmount: safePrize,
        });
        await adminRefresh();
      }
      if (profile && params.winnerUid === profile.uid && safePrize > 0) {
        setProfile((prev) => (prev ? { ...prev, demoBalance: prev.demoBalance + safePrize } : prev));
      }
      showToast(`${params.winnerIgn} কে বিজয়ী ঘোষণা ও ৳${safePrize} পুরস্কার দেওয়া হয়েছে!`);
    },
    [isAdmin, adminRefresh, profile, showToast],
  );

  const adminMarkFeedbackReviewed = useCallback(
    async (fbId: string) => {
      setFeedbacks((prev) => prev.map((f) => (f.id === fbId ? { ...f, status: 'reviewed' } : f)));
      if (isAdmin) {
        await cloudAdminMarkFeedbackReviewed(fbId);
      }
      showToast('অভিযোগ/পরামর্শ পর্যালোচিত হিসেবে চিহ্নিত হয়েছে।');
    },
    [isAdmin, showToast],
  );

  const adminDeleteFeedback = useCallback(
    async (fbId: string) => {
      setFeedbacks((prev) => prev.filter((f) => f.id !== fbId));
      if (isAdmin) {
        await cloudAdminDeleteFeedback(fbId);
      }
      showToast('বার্তাটি মুছে ফেলা হয়েছে।');
    },
    [isAdmin, showToast],
  );

  const adminSaveWinner = useCallback(
    async (input: {
      id?: string;
      maskedName: string;
      gameTitle: string;
      amount: number;
      imageUrl?: string;
    }) => {
      if (isAdmin) {
        const saved = await cloudAdminSaveLatestWinner(input);
        setLatestWinners((prev) => {
          const exists = prev.some((w) => w.id === saved.id);
          return exists ? prev.map((w) => (w.id === saved.id ? saved : w)) : [saved, ...prev];
        });
        showToast('বিজয়ীর তথ্য Firestore-এ সংরক্ষণ হয়েছে!');
      } else {
        const local: CloudLatestWinner = {
          id: input.id || `win_loc_${Date.now()}`,
          maskedName: input.maskedName.trim() || '****000',
          gameTitle: input.gameTitle.trim() || 'Boxing King',
          amount: Math.max(1, Math.round(input.amount)),
          imageUrl: input.imageUrl?.trim() || undefined,
          createdAtIso: new Date().toISOString(),
        };
        setLatestWinners((prev) => [local, ...prev.filter((w) => w.id !== local.id)]);
        showToast('বিজয়ীর তথ্য লোকাল প্রিভিউতে যোগ হয়েছে।');
      }
    },
    [isAdmin, showToast],
  );

  const adminDeleteWinner = useCallback(
    async (id: string) => {
      setLatestWinners((prev) => prev.filter((w) => w.id !== id));
      if (isAdmin) {
        await cloudAdminDeleteLatestWinner(id);
      }
      showToast('বিজয়ীর রেকর্ড মুছে ফেলা হয়েছে।');
    },
    [isAdmin, showToast],
  );

  const value: KotipotiContextValue = {
    stage,
    setStage,
    authReady,
    firebaseUser,
    profile,
    isAdmin,
    adminModalOpen,
    setAdminModalOpen,
    appSettings,
    banners,
    favorites,
    recentIds,
    transactions,
    walletRequests,
    playHistory,
    claimedRewards,
    cloudStatus,
    toastMessage,
    showToast,
    signInWithGoogle,
    registerAccount,
    logout,
    toggleFavorite,
    recordRecent,
    setLanguage,
    updateDisplayName,
    updateBoundWallet,
    addBoundWallet,
    removeBoundWallet,
    updateSecurityMeta,
    setTransactionPin,
    verifyTransactionPin,
    submitDepositRequest,
    submitWithdrawRequest,
    placeVirtualPlay,
    settleTradingPlay,
    refreshBalance,
    adminUsers,
    adminRequests,
    adminReferralClaims,
    sportsMatches: allSportsMatches,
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
    ffRegistrations,
    adminFfRegistrations,
    feedbacks,
    latestWinners,
    claimGiftCode,
    claimVipLevelReward,
    claimMonthlyRewardDay,
    claimReferralMilestone,
    registerFreeFire,
    submitFeedback,
    adminSaveGiftCode,
    adminDeleteGiftCode,
    adminSaveTournament,
    adminDeleteTournament,
    adminAwardTournamentWinner,
    adminMarkFeedbackReviewed,
    adminDeleteFeedback,
    adminSaveWinner,
    adminDeleteWinner,
  };

  return <KotipotiContext.Provider value={value}>{children}</KotipotiContext.Provider>;
}

export function useKotipoti(): KotipotiContextValue {
  const ctx = useContext(KotipotiContext);
  if (!ctx) throw new Error('useKotipoti must be used inside KotipotiProvider');
  return ctx;
}
