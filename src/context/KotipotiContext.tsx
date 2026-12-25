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
  adminCreateSportsMatch,
  adminDeleteBanner as cloudAdminDeleteBanner,
  adminDeleteFfTournament as cloudAdminDeleteFfTournament,
  adminDeleteGiftCode as cloudAdminDeleteGiftCode,
  adminDeleteSportsMatch,
  adminListAllUsers,
  adminListAllWalletRequests,
  adminListGiftCodes,
  adminListReferralClaims,
  adminResetUserTurnover as cloudAdminResetUserTurnover,
  adminReviewReferralClaim,
  adminReviewWalletRequest,
  adminSaveBanner as cloudAdminSaveBanner,
  adminSaveFfTournament as cloudAdminSaveFfTournament,
  adminSaveGiftCode as cloudAdminSaveGiftCode,
  adminUpdateSportsMatch,
  claimCloudMonthlyReward,
  claimCloudVipReward,
  createReferralClaim,
  createWalletRequest,
  loadAppSettings,
  loadBanners,
  loadFfTournaments,
  loadOrCreateUserProfile,
  loadSportsMatches,
  loadUserFfRegistrations,
  loadUserSubcollections,
  normalizeGiftCodeId,
  recordCloudPlayRound,
  redeemCloudGiftCode,
  registerFfTournament,
  saveAppSettings,
  toggleCloudFavorite,
  updatePrivateInfo,
  updateProfilePreferences,
  type CloudAppSettings,
  type CloudBanner,
  type CloudClaimedReward,
  type CloudFfRegistration,
  type CloudFfTournament,
  type CloudGiftCode,
  type CloudPlayHistoryItem,
  type CloudReferralClaim,
  type CloudSportsMatch,
  type CloudTransaction,
  type CloudUserProfile,
  type CloudWalletRequest,
  type LanguageCode,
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

export type AppStage = 'splash' | 'auth' | 'app';

export interface KotipotiProfile {
  uid: string;
  displayName: string;
  phone?: string;
  email?: string;
  boundWalletMethod?: string;
  boundWalletNumber?: string;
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
  submitDepositRequest: (params: {
    method: string;
    amount: number;
    trxId: string;
    wantsBonus?: boolean;
  }) => Promise<{ ok: boolean; message: string }>;
  submitWithdrawRequest: (params: { method: string; amount: number; accountNumber: string }) => Promise<{ ok: boolean; message: string }>;
  placeVirtualPlay: (params: {
    gameId: string;
    gameTitle: string;
    selection: string;
    outcome: string;
    stake: number;
    payout: number;
    status: 'won' | 'lost' | 'pending';
  }) => Promise<{ ok: boolean; message?: string; nextBalance?: number }>;
  refreshBalance: () => Promise<void>;
  // Admin methods
  adminUsers: AdminUserRow[];
  adminRequests: CloudWalletRequest[];
  adminReferralClaims: CloudReferralClaim[];
  sportsMatches: CloudSportsMatch[];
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
    sport: 'cricket' | 'football';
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
  claimGiftCode: (code: string) => Promise<{ ok: boolean; amount?: number; message: string }>;
  claimVipLevelReward: (level: number) => Promise<{ ok: boolean; message: string }>;
  claimMonthlyRewardDay: (dayState: RewardDayState) => Promise<{ ok: boolean; message: string }>;
  registerFreeFire: (params: {
    tournament: CloudFfTournament;
    ffUid: string;
    ffIgn: string;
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
  const [giftCodes, setGiftCodes] = useState<CloudGiftCode[]>([]);
  const [ffTournaments, setFfTournaments] = useState<CloudFfTournament[]>(DEFAULT_FF_TOURNAMENTS);
  const [ffRegistrations, setFfRegistrations] = useState<CloudFfRegistration[]>([]);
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

  // Load real app settings, banners & auth state
  useEffect(() => {
    void testFirestoreConnection();
    void loadAppSettings().then((s) => setAppSettings(s));
    void loadBanners().then((rows) => {
      if (rows.length > 0) setBanners(rows);
    });
    void loadSportsMatches().then((rows) => {
      if (rows.length > 0) setSportsMatches(rows);
    });
    void loadFfTournaments().then((rows) => {
      if (rows.length > 0) setFfTournaments(rows);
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
    return () => unsub();
  }, [showToast]);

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
      setProfile((prev) =>
        prev ? { ...prev, boundWalletMethod: method, boundWalletNumber: cleanNum } : prev,
      );
      showToast('ই-ওয়ালেট সফলভাবে সংযুক্ত হয়েছে');
      if (firebaseUser && profile && profile.authSource !== 'local-account') {
        try {
          await updatePrivateInfo(firebaseUser.uid, {
            boundWalletMethod: method,
            boundWalletNumber: cleanNum,
          });
        } catch {
          // ignore
        }
      }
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
      if (amount > profile.demoBalance) {
        return { ok: false, message: 'পর্যাপ্ত ব্যালেন্স নেই!' };
      }
      if (!accountNumber.trim() || accountNumber.trim().length < 8) {
        return { ok: false, message: 'সঠিক ওয়ালেট নম্বর দিন।' };
      }

      const now = new Date().toISOString();
      const localReq: CloudWalletRequest = {
        id: `req_w_${Date.now()}`,
        ownerId: profile.uid,
        ownerName: profile.displayName,
        requestType: 'withdraw',
        method,
        accountNumber: accountNumber.trim(),
        amount,
        status: 'pending',
        createdAtIso: now,
        updatedAtIso: now,
      };
      const localTx: CloudTransaction = {
        id: `tx_w_${Date.now()}`,
        ownerId: profile.uid,
        txType: 'withdraw_request',
        method,
        amount,
        status: 'pending',
        note: `উত্তোলন রিকোয়েস্ট (${accountNumber.trim()})`,
        createdAtIso: now,
      };

      setWalletRequests((prev) => [localReq, ...prev]);
      setTransactions((prev) => [localTx, ...prev]);

      if (firebaseUser && profile.authSource !== 'local-account') {
        try {
          const saved = await createWalletRequest({
            ownerId: firebaseUser.uid,
            ownerName: profile.displayName,
            requestType: 'withdraw',
            method,
            accountNumber: accountNumber.trim(),
            amount,
          });
          setWalletRequests((prev) => [saved, ...prev.filter((r) => r.id !== localReq.id)]);
        } catch {
          // keep local copy
        }
      }

      showToast('উত্তোলন রিকোয়েস্ট জমা হয়েছে (অ্যাডমিন অনুমোদন অপেক্ষমাণ)');
      return { ok: true, message: 'উত্তোলন রিকোয়েস্ট জমা হয়েছে।' };
    },
    [profile, appSettings, firebaseUser, showToast],
  );

  const placeVirtualPlay = useCallback(
    async (params: {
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
        id: `play_${Date.now()}`,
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

      return { ok: true, nextBalance };
    },
    [profile, firebaseUser, showToast],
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
      const [freshSettings, freshMatches, freshBanners, freshTours] = await Promise.all([
        loadAppSettings(),
        loadSportsMatches(),
        loadBanners(),
        loadFfTournaments(),
      ]);
      setAppSettings(freshSettings);
      if (freshMatches.length > 0 || isAdmin) setSportsMatches(freshMatches);
      if (freshBanners.length > 0) setBanners(freshBanners);
      if (freshTours.length > 0) setFfTournaments(freshTours);
      if (isAdmin) {
        const [users, reqs, refs, codes] = await Promise.all([
          adminListAllUsers(),
          adminListAllWalletRequests(),
          adminListReferralClaims(),
          adminListGiftCodes(),
        ]);
        setAdminUsers(users);
        setAdminRequests(reqs);
        setAdminReferralClaims(refs);
        setGiftCodes(codes);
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
        await adminReviewWalletRequest({ request: req, decision, adminNote: note });
        await adminRefresh();
        if (profile && req.ownerId === profile.uid) {
          await refreshBalance();
        }
        showToast(decision === 'approved' ? 'রিকোয়েস্ট অনুমোদিত হয়েছে!' : 'রিকোয়েস্ট বাতিল করা হয়েছে।');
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
      sport: 'cricket' | 'football';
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
      setSportsMatches((prev) =>
        prev.map((m) =>
          m.id === match.id ? { ...m, ...patch, updatedAtIso: new Date().toISOString() } : m,
        ),
      );
      if (isAdmin) {
        await adminUpdateSportsMatch(match, patch);
        showToast('ম্যাচ তথ্য ও মার্কেট আপডেট হয়েছে!');
      } else {
        showToast('লোকাল ম্যাচ তথ্য আপডেট হয়েছে।');
      }
    },
    [isAdmin, showToast],
  );

  const adminSettleMatch = useCallback(
    async (match: CloudSportsMatch, winner: 'home' | 'draw' | 'away') => {
      await adminUpdateMatch(match, { status: 'settled', winner });
      const winLabel = winner === 'home' ? match.homeTeam : winner === 'away' ? match.awayTeam : 'ড্র (Draw)';
      const winMult =
        winner === 'home' ? match.homeMultiplier : winner === 'away' ? match.awayMultiplier : match.drawMultiplier;
      const needle = `${match.homeTeam} vs ${match.awayTeam}`;
      let totalCredit = 0;

      setPlayHistory((prev) =>
        prev.map((p) => {
          if (p.gameId !== 'sports-pick' || p.status !== 'pending' || !p.selection.includes(needle)) {
            return p;
          }
          const matchedSide = p.selection.includes(`(${winLabel}`);
          if (matchedSide) {
            const payout = Math.round(p.stake * Math.max(1.01, winMult));
            totalCredit += payout;
            return { ...p, payout, status: 'won', outcome: `বিজয়ী: ${winLabel} (+৳${payout})` };
          }
          return { ...p, payout: 0, status: 'lost', outcome: `ফলাফল: ${winLabel}` };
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
    [adminUpdateMatch, showToast],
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
        return { ok: false, message: `এই পুরস্কার শুধু মাসের ${dayState.day} তারিখে দাবি করা যাবে।` };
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
    submitDepositRequest,
    submitWithdrawRequest,
    placeVirtualPlay,
    refreshBalance,
    adminUsers,
    adminRequests,
    adminReferralClaims,
    sportsMatches,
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
    claimGiftCode,
    claimVipLevelReward,
    claimMonthlyRewardDay,
    registerFreeFire,
    adminSaveGiftCode,
    adminDeleteGiftCode,
    adminSaveTournament,
    adminDeleteTournament,
  };

  return <KotipotiContext.Provider value={value}>{children}</KotipotiContext.Provider>;
}

export function useKotipoti(): KotipotiContextValue {
  const ctx = useContext(KotipotiContext);
  if (!ctx) throw new Error('useKotipoti must be used inside KotipotiProvider');
  return ctx;
}
