import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Timestamp,
  type Unsubscribe,
} from 'firebase/firestore';
import { DEFAULT_APP_SETTINGS, type BannerActionType, type BannerItem } from '../data/kotipotiData';
import type { WalletChannelType } from '../utils/kotipotiFormat';
import { resolveSportsBetSettlement, type SportsSettlementResult } from '../utils/sportsSettlement';
import {
  clampCrashMaxMultiplier,
  clampWinRate,
  DEFAULT_CRASH_MAX_MULTIPLIER,
  DEFAULT_GLOBAL_WIN_RATE,
  parseGameWinRates,
  serializeGameWinRates,
} from '../utils/gameWinRate';
import { computeWalletRequestSubmitDelta, computeWalletReviewDelta } from '../utils/walletLedger';
import { parseWalletNumberPool, sanitizeWalletPoolString } from '../utils/walletPool';
import { OperationType, db, handleFirestoreError } from './config';

export type LanguageCode = 'bn' | 'en';
export type UserTier = 'Bronze' | 'Silver' | 'Gold' | 'Diamond' | 'VIP';

export type CloudBanner = BannerItem;

export interface CloudAppSettings {
  appTitle: string;
  announcement: string;
  bkashNumber: string;
  nagadNumber: string;
  rocketNumber: string;
  upayNumber: string;
  bkashNumbersPool?: string;
  nagadNumbersPool?: string;
  rocketNumbersPool?: string;
  upayNumbersPool?: string;
  bkashType: WalletChannelType;
  nagadType: WalletChannelType;
  rocketType: WalletChannelType;
  upayType: WalletChannelType;
  minDeposit: number;
  maxDeposit: number;
  minWithdraw: number;
  referralBonus: number;
  firstDepositBonusPercent: number;
  turnoverMultiplier: number;
  disabledGames: string[];
  globalWinRate: number;
  crashMaxMultiplier: number;
  gameWinRatesJson: string;
}

export interface CloudUserProfile {
  uid: string;
  displayName: string;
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
  createdAt?: Timestamp | string;
  updatedAt?: Timestamp | string;
}

export interface CloudPrivateInfo {
  ownerId: string;
  email?: string;
  phone?: string;
  boundWalletMethod?: string;
  boundWalletNumber?: string;
  boundWalletsJson?: string;
  cryptoWallet?: string;
  hasTxPin?: boolean;
  txPinHash?: string;
}

export type CloudTxType =
  | 'deposit_demo'
  | 'deposit_request'
  | 'withdraw_request'
  | 'reward_claim'
  | 'bonus_claim'
  | 'game_entry'
  | 'game_win'
  | 'admin_adjust';

export interface CloudTransaction {
  id: string;
  ownerId: string;
  txType: CloudTxType;
  method: string;
  amount: number;
  status: 'completed' | 'pending' | 'rejected';
  note?: string;
  createdAtIso: string;
}

export interface CloudWalletRequest {
  id: string;
  ownerId: string;
  ownerName: string;
  requestType: 'deposit' | 'withdraw';
  method: string;
  accountNumber?: string;
  trxId?: string;
  amount: number;
  wantsBonus?: boolean;
  bonusAmount?: number;
  turnoverAdded?: number;
  status: 'pending' | 'approved' | 'rejected';
  adminNote?: string;
  createdAtIso: string;
  updatedAtIso: string;
}

export interface CloudPlayHistoryItem {
  id: string;
  ownerId: string;
  gameId: string;
  gameTitle: string;
  selection: string;
  outcome: string;
  stake: number;
  payout: number;
  status: 'won' | 'lost' | 'pending';
  createdAtIso: string;
}

export interface CloudClaimedReward {
  rewardId: string;
  title: string;
  amount: number;
  createdAtIso: string;
}

export interface CloudFavorite {
  itemId: string;
  title: string;
  category: string;
}

export type SportsType = 'cricket' | 'football' | 'basketball' | 'table-tennis' | 'ice-hockey';

export interface CloudSportsMatch {
  id: string;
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
  status: 'open' | 'closed' | 'settled';
  winner: '' | 'home' | 'draw' | 'away';
  createdAtIso: string;
  updatedAtIso: string;
}

export interface CloudReferralClaim {
  newUserId: string;
  newUserName: string;
  referrerCode: string;
  bonusAmount: number;
  status: 'pending' | 'approved' | 'rejected';
  createdAtIso: string;
  updatedAtIso: string;
}

export interface CloudSupportThread {
  userId: string;
  userName: string;
  userPhone?: string;
  lastMessage: string;
  lastSender: 'user' | 'admin';
  unreadAdmin: number;
  unreadUser: number;
  updatedAtIso: string;
}

export interface CloudSupportMessage {
  id: string;
  ownerId: string;
  senderRole: 'user' | 'admin';
  senderName: string;
  text: string;
  createdAtIso: string;
}

function sanitizeId(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 80) || 'item';
}

function toIso(val: unknown): string {
  if (val && typeof val === 'object' && 'toDate' in val && typeof (val as Timestamp).toDate === 'function') {
    return (val as Timestamp).toDate().toISOString();
  }
  if (typeof val === 'string') return val;
  return new Date().toISOString();
}

function safeChannelType(val: unknown): WalletChannelType {
  return val === 'payment' || val === 'agent' ? val : 'personal';
}

function mapAppSettingsData(d: Record<string, unknown>): CloudAppSettings {
  return {
    appTitle: String(d.appTitle ?? DEFAULT_APP_SETTINGS.appTitle),
    announcement: String(d.announcement ?? DEFAULT_APP_SETTINGS.announcement),
    bkashNumber: String(d.bkashNumber ?? DEFAULT_APP_SETTINGS.bkashNumber),
    nagadNumber: String(d.nagadNumber ?? DEFAULT_APP_SETTINGS.nagadNumber),
    rocketNumber: String(d.rocketNumber ?? DEFAULT_APP_SETTINGS.rocketNumber),
    upayNumber: String(d.upayNumber ?? DEFAULT_APP_SETTINGS.upayNumber),
    bkashNumbersPool: sanitizeWalletPoolString(typeof d.bkashNumbersPool === 'string' ? d.bkashNumbersPool : ''),
    nagadNumbersPool: sanitizeWalletPoolString(typeof d.nagadNumbersPool === 'string' ? d.nagadNumbersPool : ''),
    rocketNumbersPool: sanitizeWalletPoolString(typeof d.rocketNumbersPool === 'string' ? d.rocketNumbersPool : ''),
    upayNumbersPool: sanitizeWalletPoolString(typeof d.upayNumbersPool === 'string' ? d.upayNumbersPool : ''),
    bkashType: safeChannelType(d.bkashType ?? DEFAULT_APP_SETTINGS.bkashType),
    nagadType: safeChannelType(d.nagadType ?? DEFAULT_APP_SETTINGS.nagadType),
    rocketType: safeChannelType(d.rocketType ?? DEFAULT_APP_SETTINGS.rocketType),
    upayType: safeChannelType(d.upayType ?? DEFAULT_APP_SETTINGS.upayType),
    minDeposit: Number(d.minDeposit ?? DEFAULT_APP_SETTINGS.minDeposit),
    maxDeposit: Number(d.maxDeposit ?? DEFAULT_APP_SETTINGS.maxDeposit),
    minWithdraw: Number(d.minWithdraw ?? DEFAULT_APP_SETTINGS.minWithdraw),
    referralBonus: Number(d.referralBonus ?? DEFAULT_APP_SETTINGS.referralBonus),
    firstDepositBonusPercent: Number(d.firstDepositBonusPercent ?? DEFAULT_APP_SETTINGS.firstDepositBonusPercent),
    turnoverMultiplier: Number(d.turnoverMultiplier ?? DEFAULT_APP_SETTINGS.turnoverMultiplier),
    disabledGames: Array.isArray(d.disabledGames) ? d.disabledGames.map(String) : [],
    globalWinRate: clampWinRate(d.globalWinRate, DEFAULT_GLOBAL_WIN_RATE),
    crashMaxMultiplier: clampCrashMaxMultiplier(d.crashMaxMultiplier, DEFAULT_CRASH_MAX_MULTIPLIER),
    gameWinRatesJson: serializeGameWinRates(
      parseGameWinRates(typeof d.gameWinRatesJson === 'string' ? d.gameWinRatesJson : '{}'),
    ),
  };
}

export async function loadAppSettings(): Promise<CloudAppSettings> {
  try {
    const snap = await getDoc(doc(db, 'appSettings', 'global'));
    if (!snap.exists()) return { ...DEFAULT_APP_SETTINGS };
    return mapAppSettingsData(snap.data());
  } catch {
    return { ...DEFAULT_APP_SETTINGS };
  }
}

export function subscribeAppSettings(onUpdate: (settings: CloudAppSettings) => void): Unsubscribe {
  return onSnapshot(
    doc(db, 'appSettings', 'global'),
    (snap) => {
      if (snap.exists()) {
        onUpdate(mapAppSettingsData(snap.data()));
      }
    },
    () => {
      // silent fallback
    },
  );
}

export async function saveAppSettings(settings: CloudAppSettings): Promise<void> {
  const path = 'appSettings/global';
  try {
    await setDoc(doc(db, 'appSettings', 'global'), {
      appTitle: settings.appTitle.slice(0, 60) || 'কোটিপতি',
      announcement: settings.announcement.slice(0, 240),
      bkashNumber: (parseWalletNumberPool(settings.bkashNumber, settings.bkashNumbersPool)[0] ?? settings.bkashNumber).slice(0, 32),
      nagadNumber: (parseWalletNumberPool(settings.nagadNumber, settings.nagadNumbersPool)[0] ?? settings.nagadNumber).slice(0, 32),
      rocketNumber: (parseWalletNumberPool(settings.rocketNumber, settings.rocketNumbersPool)[0] ?? settings.rocketNumber).slice(0, 32),
      upayNumber: (parseWalletNumberPool(settings.upayNumber, settings.upayNumbersPool)[0] ?? settings.upayNumber).slice(0, 32),
      bkashNumbersPool: sanitizeWalletPoolString(settings.bkashNumbersPool),
      nagadNumbersPool: sanitizeWalletPoolString(settings.nagadNumbersPool),
      rocketNumbersPool: sanitizeWalletPoolString(settings.rocketNumbersPool),
      upayNumbersPool: sanitizeWalletPoolString(settings.upayNumbersPool),
      bkashType: safeChannelType(settings.bkashType),
      nagadType: safeChannelType(settings.nagadType),
      rocketType: safeChannelType(settings.rocketType),
      upayType: safeChannelType(settings.upayType),
      minDeposit: Math.max(1, Math.min(1_000_000, Number(settings.minDeposit) || 100)),
      maxDeposit: Math.max(10, Math.min(10_000_000, Number(settings.maxDeposit) || 50000)),
      minWithdraw: Math.max(1, Math.min(1_000_000, Number(settings.minWithdraw) || 300)),
      referralBonus: Math.max(0, Math.min(100_000, Number(settings.referralBonus) || 0)),
      firstDepositBonusPercent: Math.max(0, Math.min(200, Number(settings.firstDepositBonusPercent) || 0)),
      turnoverMultiplier: Math.max(0, Math.min(50, Number(settings.turnoverMultiplier) || 0)),
      disabledGames: settings.disabledGames.slice(0, 80),
      globalWinRate: clampWinRate(settings.globalWinRate, DEFAULT_GLOBAL_WIN_RATE),
      crashMaxMultiplier: clampCrashMaxMultiplier(settings.crashMaxMultiplier, DEFAULT_CRASH_MAX_MULTIPLIER),
      gameWinRatesJson: serializeGameWinRates(parseGameWinRates(settings.gameWinRatesJson)),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function loadBanners(): Promise<CloudBanner[]> {
  try {
    const snap = await getDocs(query(collection(db, 'banners'), limit(40)));
    return snap.docs
      .map((d) => {
        const data = d.data();
        const act = String(data.action ?? 'deposit');
        const safeAction: BannerActionType = ['deposit', 'rewards', 'games', 'sports', 'promotions'].includes(act)
          ? (act as BannerActionType)
          : 'deposit';
        return {
          id: d.id,
          title: String(data.title ?? 'ব্যানার'),
          imageUrl: String(data.imageUrl ?? ''),
          action: safeAction,
          active: data.active !== false,
          sortOrder: Number(data.sortOrder ?? 0),
        };
      })
      .filter((b) => Boolean(b.imageUrl))
      .sort((a, b) => a.sortOrder - b.sortOrder);
  } catch {
    return [];
  }
}

export async function adminSaveBanner(banner: CloudBanner): Promise<void> {
  const safeId = sanitizeId(banner.id || `bn_${Date.now()}`);
  const path = `banners/${safeId}`;
  try {
    await setDoc(doc(db, 'banners', safeId), {
      title: banner.title.trim().slice(0, 120) || 'ব্যানার',
      imageUrl: banner.imageUrl.trim().slice(0, 500),
      action: banner.action,
      active: Boolean(banner.active),
      sortOrder: Math.max(0, Math.min(1000, Math.round(Number(banner.sortOrder) || 0))),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function adminDeleteBanner(bannerId: string): Promise<void> {
  const path = `banners/${bannerId}`;
  try {
    await deleteDoc(doc(db, 'banners', bannerId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function loadOrCreateUserProfile(params: {
  uid: string;
  displayName: string;
  email?: string | null;
  phone?: string | null;
  referralCode: string;
}): Promise<{ profile: CloudUserProfile; privateInfo: CloudPrivateInfo }> {
  const path = `users/${params.uid}`;
  const ref = doc(db, 'users', params.uid);
  const privateRef = doc(db, 'users', params.uid, 'private', 'info');

  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const data = snap.data() as CloudUserProfile;
      let privateInfo: CloudPrivateInfo = { ownerId: params.uid };
      try {
        const pSnap = await getDoc(privateRef);
        if (pSnap.exists()) {
          const pd = pSnap.data();
          privateInfo = {
            ownerId: params.uid,
            email: typeof pd.email === 'string' ? pd.email : undefined,
            phone: typeof pd.phone === 'string' ? pd.phone : undefined,
            boundWalletMethod: typeof pd.boundWalletMethod === 'string' ? pd.boundWalletMethod : undefined,
            boundWalletNumber: typeof pd.boundWalletNumber === 'string' ? pd.boundWalletNumber : undefined,
            boundWalletsJson: typeof pd.boundWalletsJson === 'string' ? pd.boundWalletsJson : undefined,
            cryptoWallet: typeof pd.cryptoWallet === 'string' ? pd.cryptoWallet : undefined,
            hasTxPin: Boolean(pd.hasTxPin),
            txPinHash: typeof pd.txPinHash === 'string' ? pd.txPinHash : undefined,
          };
        }
      } catch {
        // ignore missing private info
      }
      return {
        profile: {
          ...data,
          demoBalance: Number(data.demoBalance ?? 0),
          todayEarnings: Number(data.todayEarnings ?? 0),
          yesterdayEarnings: Number(data.yesterdayEarnings ?? 0),
          memberCount: Number(data.memberCount ?? 0),
          eligibleReferrals: Number(data.eligibleReferrals ?? 0),
          totalWagered: Number(data.totalWagered ?? 0),
          totalWon: Number(data.totalWon ?? 0),
          turnoverRequired: Number(data.turnoverRequired ?? 0),
          turnoverCompleted: Number(data.turnoverCompleted ?? 0),
          hasUsedFirstDepositBonus: Boolean(data.hasUsedFirstDepositBonus),
        },
        privateInfo,
      };
    }

    // Strict ZERO initial balance — no free bonus or demo credit
    const freshProfile: Omit<CloudUserProfile, 'createdAt' | 'updatedAt'> = {
      uid: params.uid,
      displayName: (params.displayName || 'Kotipoti Member').slice(0, 80),
      referralCode: sanitizeId(params.referralCode).slice(0, 24),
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
    };

    await setDoc(ref, {
      ...freshProfile,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    await setDoc(privateRef, {
      ownerId: params.uid,
      email: (params.email ?? '').slice(0, 160),
      phone: (params.phone ?? '').slice(0, 24),
      boundWalletMethod: '',
      boundWalletNumber: '',
      updatedAt: serverTimestamp(),
    });

    return {
      profile: {
        ...freshProfile,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      privateInfo: {
        ownerId: params.uid,
        email: params.email ?? undefined,
        phone: params.phone ?? undefined,
      },
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function updateProfilePreferences(
  uid: string,
  patch: { displayName?: string; language?: LanguageCode },
): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      ...(patch.displayName ? { displayName: patch.displayName.slice(0, 80) } : {}),
      ...(patch.language ? { language: patch.language } : {}),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function updatePrivateInfo(
  uid: string,
  patch: {
    email?: string;
    phone?: string;
    boundWalletMethod?: string;
    boundWalletNumber?: string;
    boundWalletsJson?: string;
    cryptoWallet?: string;
    hasTxPin?: boolean;
    txPinHash?: string;
  },
): Promise<void> {
  const path = `users/${uid}/private/info`;
  try {
    await setDoc(
      doc(db, 'users', uid, 'private', 'info'),
      {
        ownerId: uid,
        ...(patch.email !== undefined ? { email: patch.email.slice(0, 160) } : {}),
        ...(patch.phone !== undefined ? { phone: patch.phone.slice(0, 24) } : {}),
        ...(patch.boundWalletMethod !== undefined
          ? { boundWalletMethod: patch.boundWalletMethod.slice(0, 40) }
          : {}),
        ...(patch.boundWalletNumber !== undefined
          ? { boundWalletNumber: patch.boundWalletNumber.slice(0, 32) }
          : {}),
        ...(patch.boundWalletsJson !== undefined
          ? { boundWalletsJson: patch.boundWalletsJson.slice(0, 4000) }
          : {}),
        ...(patch.cryptoWallet !== undefined
          ? { cryptoWallet: patch.cryptoWallet.slice(0, 120) }
          : {}),
        ...(patch.hasTxPin !== undefined ? { hasTxPin: Boolean(patch.hasTxPin) } : {}),
        ...(patch.txPinHash !== undefined ? { txPinHash: patch.txPinHash.slice(0, 128) } : {}),
        updatedAt: serverTimestamp(),
      },
      { merge: true },
    );
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function createWalletRequest(params: {
  ownerId: string;
  ownerName: string;
  requestType: 'deposit' | 'withdraw';
  method: string;
  accountNumber?: string;
  trxId?: string;
  amount: number;
  wantsBonus?: boolean;
  bonusAmount?: number;
  turnoverAdded?: number;
}): Promise<CloudWalletRequest & { nextBalance?: number }> {
  const reqId = `req_${Date.now()}_${Math.floor(Math.random() * 900 + 100)}`;
  const txId = `tx_${Date.now()}_${Math.floor(Math.random() * 900 + 100)}`;
  const path = `walletRequests/${reqId}`;
  const safeAmount = Math.max(1, Math.min(10_000_000, params.amount));
  const safeBonus = Math.max(0, Math.min(10_000_000, Math.round(Number(params.bonusAmount) || 0)));
  const safeTurnover = Math.max(0, Math.min(100_000_000, Math.round(Number(params.turnoverAdded) || 0)));

  try {
    let nextBalance: number | undefined;

    if (params.requestType === 'withdraw') {
      const userRef = doc(db, 'users', params.ownerId);
      const reqRef = doc(db, 'walletRequests', reqId);
      const txRef = doc(db, 'users', params.ownerId, 'transactions', txId);

      nextBalance = await runTransaction(db, async (tx) => {
        const userSnap = await tx.get(userRef);
        if (!userSnap.exists()) {
          throw new Error('USER_NOT_FOUND');
        }
        const currentBalance = Number(userSnap.data().demoBalance ?? 0);
        const check = computeWalletRequestSubmitDelta({
          requestType: 'withdraw',
          amount: safeAmount,
          currentBalance,
        });
        if (!check.ok) {
          throw new Error('INSUFFICIENT_BALANCE');
        }

        tx.update(userRef, {
          demoBalance: check.nextBalance,
          updatedAt: serverTimestamp(),
        });

        tx.set(reqRef, {
          ownerId: params.ownerId,
          ownerName: params.ownerName.slice(0, 80),
          requestType: 'withdraw',
          method: params.method.slice(0, 40),
          accountNumber: (params.accountNumber ?? '').slice(0, 32),
          trxId: '',
          amount: safeAmount,
          wantsBonus: false,
          bonusAmount: 0,
          turnoverAdded: 0,
          status: 'pending',
          adminNote: '',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });

        tx.set(txRef, {
          ownerId: params.ownerId,
          txType: 'withdraw_request',
          method: params.method.slice(0, 40),
          amount: safeAmount,
          status: 'pending',
          note: `উত্তোলন রিকোয়েস্ট (${params.accountNumber || 'N/A'}) — ব্যালেন্স কেটে রাখা হয়েছে`.slice(0, 160),
          createdAt: serverTimestamp(),
        });

        return check.nextBalance;
      });
    } else {
      await setDoc(doc(db, 'walletRequests', reqId), {
        ownerId: params.ownerId,
        ownerName: params.ownerName.slice(0, 80),
        requestType: 'deposit',
        method: params.method.slice(0, 40),
        accountNumber: (params.accountNumber ?? '').slice(0, 32),
        trxId: (params.trxId ?? '').slice(0, 64),
        amount: safeAmount,
        wantsBonus: Boolean(params.wantsBonus),
        bonusAmount: safeBonus,
        turnoverAdded: safeTurnover,
        status: 'pending',
        adminNote: '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      await setDoc(doc(db, 'users', params.ownerId, 'transactions', txId), {
        ownerId: params.ownerId,
        txType: 'deposit_request',
        method: params.method.slice(0, 40),
        amount: safeAmount,
        status: 'pending',
        note: `ডিপোজিট রিকোয়েস্ট (TrxID: ${params.trxId || 'N/A'})${safeBonus > 0 ? ` + বোনাস ৳${safeBonus}` : ''}`.slice(0, 160),
        createdAt: serverTimestamp(),
      });
    }

    const now = new Date().toISOString();
    return {
      id: reqId,
      ownerId: params.ownerId,
      ownerName: params.ownerName,
      requestType: params.requestType,
      method: params.method,
      accountNumber: params.accountNumber,
      trxId: params.trxId,
      amount: safeAmount,
      wantsBonus: Boolean(params.wantsBonus),
      bonusAmount: safeBonus,
      turnoverAdded: safeTurnover,
      status: 'pending',
      createdAtIso: now,
      updatedAtIso: now,
      nextBalance,
    };
  } catch (err) {
    if (err instanceof Error && (err.message === 'INSUFFICIENT_BALANCE' || err.message === 'USER_NOT_FOUND')) {
      throw err;
    }
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function recordCloudPlayRound(params: {
  uid: string;
  playId?: string;
  nextBalance: number;
  nextTotalWagered: number;
  nextTotalWon: number;
  nextTurnoverCompleted?: number;
  nextTier?: UserTier;
  gameId: string;
  gameTitle: string;
  selection: string;
  outcome: string;
  stake: number;
  payout: number;
  status: 'won' | 'lost' | 'pending';
}): Promise<CloudPlayHistoryItem> {
  const playId = params.playId
    ? sanitizeId(params.playId)
    : `play_${Date.now()}_${Math.floor(Math.random() * 900 + 100)}`;
  const path = `users/${params.uid}/playHistory/${playId}`;
  try {
    const updatePatch: Record<string, unknown> = {
      demoBalance: Math.max(0, Math.min(100_000_000, params.nextBalance)),
      totalWagered: Math.max(0, params.nextTotalWagered),
      totalWon: Math.max(0, params.nextTotalWon),
      updatedAt: serverTimestamp(),
    };
    if (params.nextTurnoverCompleted !== undefined) {
      updatePatch.turnoverCompleted = Math.max(0, params.nextTurnoverCompleted);
    }
    if (params.nextTier) {
      updatePatch.tier = params.nextTier;
    }
    await updateDoc(doc(db, 'users', params.uid), updatePatch);

    await setDoc(doc(db, 'users', params.uid, 'playHistory', playId), {
      ownerId: params.uid,
      gameId: params.gameId.slice(0, 60),
      gameTitle: params.gameTitle.slice(0, 80),
      selection: params.selection.slice(0, 120),
      outcome: params.outcome.slice(0, 120),
      stake: Math.max(0, params.stake),
      payout: Math.max(0, params.payout),
      status: params.status,
      createdAt: serverTimestamp(),
    });

    return {
      id: playId,
      ownerId: params.uid,
      gameId: params.gameId,
      gameTitle: params.gameTitle,
      selection: params.selection,
      outcome: params.outcome,
      stake: params.stake,
      payout: params.payout,
      status: params.status,
      createdAtIso: new Date().toISOString(),
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function loadUserSubcollections(uid: string): Promise<{
  favorites: CloudFavorite[];
  transactions: CloudTransaction[];
  claimedRewards: CloudClaimedReward[];
  playHistory: CloudPlayHistoryItem[];
  walletRequests: CloudWalletRequest[];
}> {
  try {
    const favQ = query(collection(db, 'users', uid, 'favorites'), where('ownerId', '==', uid), limit(50));
    const txQ = query(
      collection(db, 'users', uid, 'transactions'),
      where('ownerId', '==', uid),
      orderBy('createdAt', 'desc'),
      limit(40),
    );
    const rewQ = query(collection(db, 'users', uid, 'claimedRewards'), where('ownerId', '==', uid), limit(30));
    const playQ = query(
      collection(db, 'users', uid, 'playHistory'),
      where('ownerId', '==', uid),
      orderBy('createdAt', 'desc'),
      limit(40),
    );
    const reqQ = query(
      collection(db, 'walletRequests'),
      where('ownerId', '==', uid),
      limit(40),
    );

    const [favSnap, txSnap, rewSnap, playSnap, reqSnap] = await Promise.all([
      getDocs(favQ),
      getDocs(txQ),
      getDocs(rewQ),
      getDocs(playQ),
      getDocs(reqQ),
    ]);

    return {
      favorites: favSnap.docs.map((d) => {
        const data = d.data();
        return {
          itemId: String(data.itemId ?? d.id),
          title: String(data.title ?? ''),
          category: String(data.category ?? 'hot'),
        };
      }),
      transactions: txSnap.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          ownerId: uid,
          txType: (data.txType as CloudTxType) ?? 'deposit_request',
          method: String(data.method ?? 'Wallet'),
          amount: Number(data.amount ?? 0),
          status: (data.status as CloudTransaction['status']) ?? 'completed',
          note: typeof data.note === 'string' ? data.note : undefined,
          createdAtIso: toIso(data.createdAt),
        };
      }),
      claimedRewards: rewSnap.docs.map((d) => {
        const data = d.data();
        return {
          rewardId: String(data.rewardId ?? d.id),
          title: String(data.title ?? ''),
          amount: Number(data.amount ?? 0),
          createdAtIso: toIso(data.createdAt),
        };
      }),
      playHistory: playSnap.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          ownerId: uid,
          gameId: String(data.gameId ?? ''),
          gameTitle: String(data.gameTitle ?? ''),
          selection: String(data.selection ?? ''),
          outcome: String(data.outcome ?? ''),
          stake: Number(data.stake ?? 0),
          payout: Number(data.payout ?? 0),
          status: (data.status as CloudPlayHistoryItem['status']) ?? 'lost',
          createdAtIso: toIso(data.createdAt),
        };
      }),
      walletRequests: reqSnap.docs
        .map((d) => {
          const data = d.data();
          return {
            id: d.id,
            ownerId: String(data.ownerId ?? uid),
            ownerName: String(data.ownerName ?? ''),
            requestType: (data.requestType as 'deposit' | 'withdraw') ?? 'deposit',
            method: String(data.method ?? ''),
            accountNumber: typeof data.accountNumber === 'string' ? data.accountNumber : undefined,
            trxId: typeof data.trxId === 'string' ? data.trxId : undefined,
            amount: Number(data.amount ?? 0),
            wantsBonus: Boolean(data.wantsBonus),
            bonusAmount: Number(data.bonusAmount ?? 0),
            turnoverAdded: Number(data.turnoverAdded ?? 0),
            status: (data.status as CloudWalletRequest['status']) ?? 'pending',
            adminNote: typeof data.adminNote === 'string' ? data.adminNote : undefined,
            createdAtIso: toIso(data.createdAt),
            updatedAtIso: toIso(data.updatedAt),
          };
        })
        .sort((a, b) => b.createdAtIso.localeCompare(a.createdAtIso)),
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, `users/${uid}/subcollections`);
  }
}

export async function toggleCloudFavorite(
  uid: string,
  item: CloudFavorite,
  isAdding: boolean,
): Promise<void> {
  const safeId = sanitizeId(item.itemId);
  const path = `users/${uid}/favorites/${safeId}`;
  try {
    const ref = doc(db, 'users', uid, 'favorites', safeId);
    if (isAdding) {
      await setDoc(ref, {
        ownerId: uid,
        itemId: safeId,
        title: item.title.slice(0, 100),
        category: item.category.slice(0, 40),
        createdAt: serverTimestamp(),
      });
    } else {
      await deleteDoc(ref);
    }
  } catch (err) {
    handleFirestoreError(err, isAdding ? OperationType.CREATE : OperationType.DELETE, path);
  }
}

/* ────────────────────── Admin-Only Firestore Methods ────────────────────── */

export async function adminListAllUsers(): Promise<(CloudUserProfile & { email?: string; phone?: string })[]> {
  const path = 'users';
  try {
    const snap = await getDocs(query(collection(db, 'users'), limit(100)));
    const rows = await Promise.all(
      snap.docs.map(async (d) => {
        const data = d.data() as CloudUserProfile;
        let email: string | undefined;
        let phone: string | undefined;
        try {
          const pSnap = await getDoc(doc(db, 'users', d.id, 'private', 'info'));
          if (pSnap.exists()) {
            const pd = pSnap.data();
            email = typeof pd.email === 'string' && pd.email ? pd.email : undefined;
            phone = typeof pd.phone === 'string' && pd.phone ? pd.phone : undefined;
          }
        } catch {
          // ignore
        }
        return {
          ...data,
          uid: d.id,
          demoBalance: Number(data.demoBalance ?? 0),
          totalWagered: Number(data.totalWagered ?? 0),
          totalWon: Number(data.totalWon ?? 0),
          turnoverRequired: Number(data.turnoverRequired ?? 0),
          turnoverCompleted: Number(data.turnoverCompleted ?? 0),
          hasUsedFirstDepositBonus: Boolean(data.hasUsedFirstDepositBonus),
          createdAt: toIso(data.createdAt),
          updatedAt: toIso(data.updatedAt),
          email,
          phone,
        };
      }),
    );
    return rows;
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function adminListAllWalletRequests(): Promise<CloudWalletRequest[]> {
  const path = 'walletRequests';
  try {
    const snap = await getDocs(query(collection(db, 'walletRequests'), limit(100)));
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          ownerId: String(data.ownerId ?? ''),
          ownerName: String(data.ownerName ?? ''),
          requestType: (data.requestType as 'deposit' | 'withdraw') ?? 'deposit',
          method: String(data.method ?? ''),
          accountNumber: typeof data.accountNumber === 'string' ? data.accountNumber : undefined,
          trxId: typeof data.trxId === 'string' ? data.trxId : undefined,
          amount: Number(data.amount ?? 0),
          wantsBonus: Boolean(data.wantsBonus),
          bonusAmount: Number(data.bonusAmount ?? 0),
          turnoverAdded: Number(data.turnoverAdded ?? 0),
          status: (data.status as CloudWalletRequest['status']) ?? 'pending',
          adminNote: typeof data.adminNote === 'string' ? data.adminNote : undefined,
          createdAtIso: toIso(data.createdAt),
          updatedAtIso: toIso(data.updatedAt),
        };
      })
      .sort((a, b) => b.createdAtIso.localeCompare(a.createdAtIso));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function adminReviewWalletRequest(params: {
  request: CloudWalletRequest;
  decision: 'approved' | 'rejected';
  adminNote?: string;
}): Promise<{ refunded: boolean; applied: boolean; amount: number }> {
  const safeReqId = sanitizeId(params.request.id);
  const reqPath = `walletRequests/${safeReqId}`;
  const reqRef = doc(db, 'walletRequests', safeReqId);

  try {
    return await runTransaction(db, async (tx) => {
      const reqSnap = await tx.get(reqRef);
      if (!reqSnap.exists()) {
        return { refunded: false, applied: false, amount: 0 };
      }
      const rd = reqSnap.data();
      const ownerId = String(rd.ownerId ?? params.request.ownerId);
      const userRef = doc(db, 'users', ownerId);
      const userSnap = await tx.get(userRef);

      const reqType = (rd.requestType === 'withdraw' ? 'withdraw' : 'deposit') as 'deposit' | 'withdraw';
      const reqStatus = String(rd.status ?? 'pending') as 'pending' | 'approved' | 'rejected';
      const amount = Math.max(0, Number(rd.amount ?? params.request.amount ?? 0));
      const method = String(rd.method ?? params.request.method ?? '').slice(0, 40);
      const hasUsedBonus = userSnap.exists() ? Boolean(userSnap.data().hasUsedFirstDepositBonus) : false;

      const delta = computeWalletReviewDelta({
        requestType: reqType,
        currentStatus: reqStatus,
        decision: params.decision,
        amount,
        wantsBonus: Boolean(rd.wantsBonus),
        bonusAmount: Number(rd.bonusAmount ?? 0),
        turnoverAdded: Number(rd.turnoverAdded ?? 0),
        hasUsedFirstDepositBonus: hasUsedBonus,
      });

      if (!delta.allowed) {
        return { refunded: false, applied: false, amount: 0 };
      }

      tx.update(reqRef, {
        status: params.decision,
        adminNote: (params.adminNote ?? '').slice(0, 160),
        updatedAt: serverTimestamp(),
      });

      if (userSnap.exists()) {
        const ud = userSnap.data();
        const current = Number(ud.demoBalance ?? 0);
        const userPatch: Record<string, unknown> = {};
        if (delta.balanceDelta !== 0) {
          userPatch.demoBalance = Math.max(0, Math.min(100_000_000, current + delta.balanceDelta));
        }
        if (delta.appliedTurnover > 0) {
          userPatch.turnoverRequired = Math.max(0, Number(ud.turnoverRequired ?? 0) + delta.appliedTurnover);
        }
        if (delta.appliedBonus > 0) {
          userPatch.hasUsedFirstDepositBonus = true;
        }
        if (Object.keys(userPatch).length > 0) {
          userPatch.updatedAt = serverTimestamp();
          tx.update(userRef, userPatch);
        }
      }

      if (delta.shouldCreateTx) {
        const txId = `${delta.txIdPrefix}_${safeReqId}`.slice(0, 120);
        const txRef = doc(db, 'users', ownerId, 'transactions', txId);
        let note = '';
        if (reqType === 'withdraw' && params.decision === 'rejected') {
          note = `উত্তোলন বাতিল — ব্যালেন্স ফেরত (${method})`;
        } else if (reqType === 'withdraw' && params.decision === 'approved') {
          note = `অ্যাডমিন অনুমোদিত উত্তোলন (${method})`;
        } else if (reqType === 'deposit' && params.decision === 'approved') {
          note = `অ্যাডমিন অনুমোদিত ডিপোজিট (${method})${delta.appliedBonus > 0 ? ` + বোনাস ৳${delta.appliedBonus} (টার্নওভার ৳${delta.appliedTurnover})` : ''}`;
        } else {
          note = `অ্যাডমিন বাতিলকৃত ডিপোজিট (${method})`;
        }

        tx.set(txRef, {
          ownerId,
          txType: delta.txType,
          method,
          amount: delta.txAmount,
          status: delta.txStatus,
          note: note.slice(0, 160),
          createdAt: serverTimestamp(),
        });
      }

      return {
        refunded: reqType === 'withdraw' && params.decision === 'rejected',
        applied: true,
        amount: delta.txAmount,
      };
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, reqPath);
  }
}

export async function adminResetUserTurnover(uid: string): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      turnoverRequired: 0,
      turnoverCompleted: 0,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function adminAdjustUserBalance(params: {
  uid: string;
  nextBalance: number;
  note: string;
}): Promise<void> {
  const path = `users/${params.uid}`;
  try {
    const safeBalance = Math.max(0, Math.min(100_000_000, Math.round(params.nextBalance)));
    await updateDoc(doc(db, 'users', params.uid), {
      demoBalance: safeBalance,
      updatedAt: serverTimestamp(),
    });
    const txId = `tx_adj_${Date.now()}_${Math.floor(Math.random() * 900 + 100)}`;
    await setDoc(doc(db, 'users', params.uid, 'transactions', txId), {
      ownerId: params.uid,
      txType: 'admin_adjust',
      method: 'Admin Panel',
      amount: safeBalance,
      status: 'completed',
      note: params.note.slice(0, 160) || 'অ্যাডমিন ব্যালেন্স আপডেট',
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function saveCloudPick(params: {
  uid: string;
  matchId: string;
  selection: 'home' | 'draw' | 'away';
  marginGuess?: string;
}): Promise<void> {
  const safeId = sanitizeId(params.matchId);
  const path = `users/${params.uid}/picks/${safeId}`;
  try {
    await setDoc(doc(db, 'users', params.uid, 'picks', safeId), {
      ownerId: params.uid,
      matchId: safeId,
      selection: params.selection,
      ...(params.marginGuess ? { marginGuess: params.marginGuess.slice(0, 40) } : {}),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function saveCloudDraw(params: {
  uid: string;
  drawId: string;
  formatLabel: string;
  algorithm: 'csprng' | 'seeded-prng';
  results: string[];
  commitmentHash: string;
}): Promise<void> {
  const safeId = sanitizeId(params.drawId);
  const path = `users/${params.uid}/draws/${safeId}`;
  try {
    await setDoc(doc(db, 'users', params.uid, 'draws', safeId), {
      ownerId: params.uid,
      formatLabel: params.formatLabel.slice(0, 80),
      algorithm: params.algorithm,
      results: params.results.slice(0, 25).map((r) => String(r).slice(0, 80)),
      commitmentHash: params.commitmentHash.slice(0, 128),
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

/* ────────────────────── Sports Matches & Multipliers CRUD ────────────────────── */

function safeSportType(raw: unknown): SportsType {
  if (raw === 'cricket' || raw === 'football' || raw === 'basketball' || raw === 'table-tennis' || raw === 'ice-hockey') {
    return raw;
  }
  return 'football';
}

export async function loadSportsMatches(): Promise<CloudSportsMatch[]> {
  try {
    const q = query(collection(db, 'sportsMatches'), limit(60));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          sport: safeSportType(data.sport),
          league: String(data.league ?? ''),
          homeTeam: String(data.homeTeam ?? ''),
          awayTeam: String(data.awayTeam ?? ''),
          kickoffText: String(data.kickoffText ?? ''),
          liveScore: typeof data.liveScore === 'string' && data.liveScore ? data.liveScore : '',
          note: typeof data.note === 'string' && data.note ? data.note : '',
          marketsJson: typeof data.marketsJson === 'string' && data.marketsJson ? data.marketsJson : '',
          homeMultiplier: Math.max(1.01, Math.min(50, Number(data.homeMultiplier ?? 1.8))),
          drawMultiplier: Math.max(0, Math.min(50, Number(data.drawMultiplier ?? 0))),
          awayMultiplier: Math.max(1.01, Math.min(50, Number(data.awayMultiplier ?? 1.9))),
          status: (['open', 'closed', 'settled'].includes(String(data.status))
            ? String(data.status)
            : 'open') as CloudSportsMatch['status'],
          winner: (['', 'home', 'draw', 'away'].includes(String(data.winner ?? ''))
            ? String(data.winner ?? '')
            : '') as CloudSportsMatch['winner'],
          createdAtIso: toIso(data.createdAt),
          updatedAtIso: toIso(data.updatedAt),
        };
      })
      .sort((a, b) => b.createdAtIso.localeCompare(a.createdAtIso));
  } catch {
    return [];
  }
}

export async function adminCreateSportsMatch(input: {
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
}): Promise<CloudSportsMatch> {
  const matchId = `m_${Date.now()}_${Math.floor(Math.random() * 900 + 100)}`;
  const path = `sportsMatches/${matchId}`;
  const safeHome = Math.max(1.01, Math.min(50, Number(input.homeMultiplier) || 1.8));
  const safeDraw = Math.max(0, Math.min(50, Number(input.drawMultiplier) || 0));
  const safeAway = Math.max(1.01, Math.min(50, Number(input.awayMultiplier) || 1.9));
  const safeLiveScore = (input.liveScore ?? '').trim().slice(0, 60);
  const safeNote = (input.note ?? '').trim().slice(0, 200);
  const safeMarketsJson = (input.marketsJson ?? '').slice(0, 12000);
  try {
    await setDoc(doc(db, 'sportsMatches', matchId), {
      sport: input.sport,
      league: input.league.trim().slice(0, 60) || (input.sport === 'cricket' ? 'Cricket' : 'Football'),
      homeTeam: input.homeTeam.trim().slice(0, 60) || 'Team A',
      awayTeam: input.awayTeam.trim().slice(0, 60) || 'Team B',
      kickoffText: input.kickoffText.trim().slice(0, 60),
      liveScore: safeLiveScore,
      note: safeNote,
      marketsJson: safeMarketsJson,
      homeMultiplier: safeHome,
      drawMultiplier: safeDraw,
      awayMultiplier: safeAway,
      status: 'open',
      winner: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    const now = new Date().toISOString();
    return {
      id: matchId,
      sport: input.sport,
      league: input.league.trim().slice(0, 60) || (input.sport === 'cricket' ? 'Cricket' : 'Football'),
      homeTeam: input.homeTeam.trim().slice(0, 60) || 'Team A',
      awayTeam: input.awayTeam.trim().slice(0, 60) || 'Team B',
      kickoffText: input.kickoffText.trim().slice(0, 60),
      liveScore: safeLiveScore,
      note: safeNote,
      marketsJson: safeMarketsJson,
      homeMultiplier: safeHome,
      drawMultiplier: safeDraw,
      awayMultiplier: safeAway,
      status: 'open',
      winner: '',
      createdAtIso: now,
      updatedAtIso: now,
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function adminUpdateSportsMatch(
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
): Promise<void> {
  const path = `sportsMatches/${match.id}`;
  try {
    await updateDoc(doc(db, 'sportsMatches', match.id), {
      sport: match.sport,
      league: (patch.league ?? match.league).trim().slice(0, 60),
      homeTeam: match.homeTeam.trim().slice(0, 60),
      awayTeam: match.awayTeam.trim().slice(0, 60),
      kickoffText: (patch.kickoffText ?? match.kickoffText).trim().slice(0, 60),
      liveScore: (patch.liveScore ?? match.liveScore ?? '').trim().slice(0, 60),
      note: (patch.note ?? match.note ?? '').trim().slice(0, 200),
      marketsJson: (patch.marketsJson ?? match.marketsJson ?? '').slice(0, 12000),
      homeMultiplier: Math.max(1.01, Math.min(50, Number(patch.homeMultiplier ?? match.homeMultiplier) || 1.8)),
      drawMultiplier: Math.max(0, Math.min(50, Number(patch.drawMultiplier ?? match.drawMultiplier) || 0)),
      awayMultiplier: Math.max(1.01, Math.min(50, Number(patch.awayMultiplier ?? match.awayMultiplier) || 1.9)),
      status: patch.status ?? match.status,
      winner: patch.winner ?? match.winner,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export function subscribeSportsMatches(
  onUpdate: (rows: CloudSportsMatch[]) => void,
): Unsubscribe {
  const q = query(collection(db, 'sportsMatches'), limit(60));
  return onSnapshot(
    q,
    (snap) => {
      const rows = snap.docs
        .map((d) => {
          const data = d.data();
          return {
            id: d.id,
            sport: safeSportType(data.sport),
            league: String(data.league ?? ''),
            homeTeam: String(data.homeTeam ?? ''),
            awayTeam: String(data.awayTeam ?? ''),
            kickoffText: String(data.kickoffText ?? ''),
            liveScore: typeof data.liveScore === 'string' && data.liveScore ? data.liveScore : '',
            note: typeof data.note === 'string' && data.note ? data.note : '',
            marketsJson: typeof data.marketsJson === 'string' && data.marketsJson ? data.marketsJson : '',
            homeMultiplier: Math.max(1.01, Math.min(50, Number(data.homeMultiplier ?? 1.8))),
            drawMultiplier: Math.max(0, Math.min(50, Number(data.drawMultiplier ?? 0))),
            awayMultiplier: Math.max(1.01, Math.min(50, Number(data.awayMultiplier ?? 1.9))),
            status: (['open', 'closed', 'settled'].includes(String(data.status))
              ? String(data.status)
              : 'open') as CloudSportsMatch['status'],
            winner: (['', 'home', 'draw', 'away'].includes(String(data.winner ?? ''))
              ? String(data.winner ?? '')
              : '') as CloudSportsMatch['winner'],
            createdAtIso: toIso(data.createdAt),
            updatedAtIso: toIso(data.updatedAt),
          };
        })
        .sort((a, b) => b.createdAtIso.localeCompare(a.createdAtIso));
      onUpdate(rows);
    },
    () => {
      // Ignore transient listener errors gracefully
    },
  );
}

/**
 * Atomically settles a single pending sports-pick bet inside a Firestore transaction.
 * Uses deterministic transaction ID `tx_sw_${playId}` and checks `status === 'pending'`
 * inside the transaction so double-payouts are mathematically impossible.
 */
export async function settleSingleSportsBetTransaction(params: {
  uid: string;
  playId: string;
  match: CloudSportsMatch;
}): Promise<{ playId: string; result: SportsSettlementResult; nextBalance: number; nextTotalWon: number } | null> {
  const safeUid = sanitizeId(params.uid);
  const safePlayId = sanitizeId(params.playId);
  const playRef = doc(db, 'users', safeUid, 'playHistory', safePlayId);
  const userRef = doc(db, 'users', safeUid);
  const txRef = doc(db, 'users', safeUid, 'transactions', `tx_sw_${safePlayId}`.slice(0, 120));

  try {
    return await runTransaction(db, async (tx) => {
      const playSnap = await tx.get(playRef);
      if (!playSnap.exists()) return null;
      const playData = playSnap.data();
      if (playData.status !== 'pending' || playData.gameId !== 'sports-pick') return null;

      const userSnap = await tx.get(userRef);
      if (!userSnap.exists()) return null;
      const userData = userSnap.data();

      const res = resolveSportsBetSettlement(
        {
          id: safePlayId,
          gameId: String(playData.gameId ?? ''),
          selection: String(playData.selection ?? ''),
          stake: Number(playData.stake ?? 0),
          status: String(playData.status ?? '') as 'pending' | 'won' | 'lost',
        },
        params.match,
      );
      if (!res) return null;

      tx.update(playRef, {
        status: res.status,
        payout: res.payout,
        outcome: res.outcome.slice(0, 120),
      });

      const prevBal = Number(userData.demoBalance ?? 0);
      const prevWon = Number(userData.totalWon ?? 0);
      const nextBalance = res.won
        ? Math.max(0, Math.min(100_000_000, prevBal + res.payout))
        : prevBal;
      const nextTotalWon = res.won
        ? Math.max(0, Math.min(1_000_000_000, prevWon + res.payout))
        : prevWon;

      if (res.won && res.payout > 0) {
        tx.update(userRef, {
          demoBalance: nextBalance,
          totalWon: nextTotalWon,
          updatedAt: serverTimestamp(),
        });
        tx.set(txRef, {
          ownerId: safeUid,
          txType: 'game_win',
          method: 'BTi Sports',
          amount: res.payout,
          status: 'completed',
          note: `${params.match.homeTeam} vs ${params.match.awayTeam} · ${res.winLabel}`.slice(0, 160),
          createdAt: serverTimestamp(),
        });
      }

      return { playId: safePlayId, result: res, nextBalance, nextTotalWon };
    });
  } catch {
    return null;
  }
}

/**
 * Atomically settles a pending `trading-pro` playHistory doc (where stake was already deducted
 * when the user pressed BUY/SELL) and credits `payout` inside a Firestore transaction.
 */
export async function settleTradingPlayTransaction(params: {
  uid: string;
  playId: string;
  status: 'won' | 'lost';
  payout: number;
  outcome: string;
  method: string;
}): Promise<{ nextBalance: number; nextTotalWon: number } | null> {
  const safeUid = sanitizeId(params.uid);
  const safePlayId = sanitizeId(params.playId);
  const safePayout = Math.max(0, Math.round(params.payout));
  const playRef = doc(db, 'users', safeUid, 'playHistory', safePlayId);
  const userRef = doc(db, 'users', safeUid);
  const txRef = doc(db, 'users', safeUid, 'transactions', `tx_tr_${safePlayId}`.slice(0, 120));

  try {
    return await runTransaction(db, async (tx) => {
      const playSnap = await tx.get(playRef);
      if (!playSnap.exists()) return null;
      const pd = playSnap.data();
      if (pd.status !== 'pending' || pd.gameId !== 'trading-pro') return null;

      const userSnap = await tx.get(userRef);
      if (!userSnap.exists()) return null;
      const ud = userSnap.data();

      tx.update(playRef, {
        status: params.status,
        payout: safePayout,
        outcome: params.outcome.slice(0, 120),
      });

      const prevBal = Number(ud.demoBalance ?? 0);
      const prevWon = Number(ud.totalWon ?? 0);
      const nextBalance =
        safePayout > 0 ? Math.max(0, Math.min(100_000_000, prevBal + safePayout)) : prevBal;
      const nextTotalWon =
        safePayout > 0 ? Math.max(0, Math.min(1_000_000_000, prevWon + safePayout)) : prevWon;

      if (safePayout > 0) {
        tx.update(userRef, {
          demoBalance: nextBalance,
          totalWon: nextTotalWon,
          updatedAt: serverTimestamp(),
        });
        tx.set(txRef, {
          ownerId: safeUid,
          txType: 'game_win',
          method: params.method.slice(0, 40),
          amount: safePayout,
          status: 'completed',
          note: `${params.method}: ${params.outcome}`.slice(0, 160),
          createdAt: serverTimestamp(),
        });
      }

      return { nextBalance, nextTotalWon };
    });
  } catch {
    return null;
  }
}

/**
 * Admin-only: scans all user playHistory docs for pending bets matching the settled match
 * and atomically pays out every winning user in Firestore.
 */
export async function adminSettleAllUsersForMatch(match: CloudSportsMatch): Promise<{
  settledCount: number;
  wonCount: number;
  totalPaid: number;
  usersPaid: number;
}> {
  let settledCount = 0;
  let wonCount = 0;
  let totalPaid = 0;
  const paidUsers = new Set<string>();

  try {
    const usersSnap = await getDocs(query(collection(db, 'users'), limit(300)));
    for (const userDoc of usersSnap.docs) {
      const uid = userDoc.id;
      try {
        const pendingQ = query(
          collection(db, 'users', uid, 'playHistory'),
          where('status', '==', 'pending'),
          limit(60),
        );
        const pendingSnap = await getDocs(pendingQ);
        for (const pDoc of pendingSnap.docs) {
          const pData = pDoc.data();
          if (pData.gameId !== 'sports-pick') continue;
          const preview = resolveSportsBetSettlement(
            {
              id: pDoc.id,
              gameId: 'sports-pick',
              selection: String(pData.selection ?? ''),
              stake: Number(pData.stake ?? 0),
              status: 'pending',
            },
            match,
          );
          if (!preview) continue;
          const settled = await settleSingleSportsBetTransaction({
            uid,
            playId: pDoc.id,
            match,
          });
          if (settled) {
            settledCount += 1;
            if (settled.result.won) {
              wonCount += 1;
              totalPaid += settled.result.payout;
              paidUsers.add(uid);
            }
          }
        }
      } catch {
        // Continue settling other users even if one user fails
      }
    }
  } catch {
    // Return partial summary gracefully
  }

  return { settledCount, wonCount, totalPaid, usersPaid: paidUsers.size };
}

/**
 * Owner auto-settlement: settles any pending sports-pick bets for the signed-in user
 * whenever a match or custom market has been settled by the Admin Panel.
 */
export async function settleUserPendingSportsBets(
  uid: string,
  matches: CloudSportsMatch[],
): Promise<{
  settledCount: number;
  wonCount: number;
  totalPaid: number;
  settledItems: { playId: string; result: SportsSettlementResult }[];
  latestBalance?: number;
  latestTotalWon?: number;
}> {
  const settledItems: { playId: string; result: SportsSettlementResult }[] = [];
  let wonCount = 0;
  let totalPaid = 0;
  let latestBalance: number | undefined;
  let latestTotalWon: number | undefined;

  if (!uid || matches.length === 0) {
    return { settledCount: 0, wonCount: 0, totalPaid: 0, settledItems };
  }

  try {
    const pendingQ = query(
      collection(db, 'users', uid, 'playHistory'),
      where('ownerId', '==', uid),
      limit(60),
    );
    const pendingSnap = await getDocs(pendingQ);
    if (pendingSnap.empty) {
      return { settledCount: 0, wonCount: 0, totalPaid: 0, settledItems };
    }

    for (const pDoc of pendingSnap.docs) {
      const pData = pDoc.data();
      if (pData.gameId !== 'sports-pick' || pData.status !== 'pending') continue;
      for (const match of matches) {
        const preview = resolveSportsBetSettlement(
          {
            id: pDoc.id,
            gameId: 'sports-pick',
            selection: String(pData.selection ?? ''),
            stake: Number(pData.stake ?? 0),
            status: 'pending',
          },
          match,
        );
        if (!preview) continue;
        const settled = await settleSingleSportsBetTransaction({
          uid,
          playId: pDoc.id,
          match,
        });
        if (settled) {
          settledItems.push({ playId: settled.playId, result: settled.result });
          if (settled.result.won) {
            wonCount += 1;
            totalPaid += settled.result.payout;
            latestBalance = settled.nextBalance;
            latestTotalWon = settled.nextTotalWon;
          }
        }
        break;
      }
    }
  } catch {
    // Gracefully skip if offline
  }

  return {
    settledCount: settledItems.length,
    wonCount,
    totalPaid,
    settledItems,
    latestBalance,
    latestTotalWon,
  };
}

export async function adminDeleteSportsMatch(matchId: string): Promise<void> {
  const path = `sportsMatches/${matchId}`;
  try {
    await deleteDoc(doc(db, 'sportsMatches', matchId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

/* ────────────────────── Friend Referral Bonus Claims ────────────────────── */

export async function createReferralClaim(params: {
  newUserId: string;
  newUserName: string;
  referrerCode: string;
  bonusAmount: number;
}): Promise<void> {
  const path = `referralClaims/${params.newUserId}`;
  const cleanCode = sanitizeId(params.referrerCode).slice(0, 24);
  if (cleanCode.length < 3) return;
  try {
    await setDoc(doc(db, 'referralClaims', params.newUserId), {
      newUserId: params.newUserId,
      newUserName: params.newUserName.trim().slice(0, 80) || 'নতুন সদস্য',
      referrerCode: cleanCode,
      bonusAmount: Math.max(0, Math.min(100_000, Math.round(params.bonusAmount))),
      status: 'pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch {
    // Ignore duplicate claim or offline errors cleanly
  }
}

export async function adminListReferralClaims(): Promise<CloudReferralClaim[]> {
  try {
    const snap = await getDocs(query(collection(db, 'referralClaims'), limit(100)));
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          newUserId: d.id,
          newUserName: String(data.newUserName ?? ''),
          referrerCode: String(data.referrerCode ?? ''),
          bonusAmount: Number(data.bonusAmount ?? 0),
          status: (['pending', 'approved', 'rejected'].includes(String(data.status))
            ? String(data.status)
            : 'pending') as CloudReferralClaim['status'],
          createdAtIso: toIso(data.createdAt),
          updatedAtIso: toIso(data.updatedAt),
        };
      })
      .sort((a, b) => b.createdAtIso.localeCompare(a.createdAtIso));
  } catch {
    return [];
  }
}

export async function adminReviewReferralClaim(params: {
  claim: CloudReferralClaim;
  decision: 'approved' | 'rejected';
}): Promise<boolean> {
  try {
    await updateDoc(doc(db, 'referralClaims', params.claim.newUserId), {
      status: params.decision,
      updatedAt: serverTimestamp(),
    });

    if (params.decision === 'approved') {
      // Find referrer by referralCode
      const q = query(
        collection(db, 'users'),
        where('referralCode', '==', params.claim.referrerCode),
        limit(1),
      );
      const snap = await getDocs(q);
      if (snap.empty) return false;
      const refDoc = snap.docs[0];
      const refData = refDoc.data();
      const nextBalance = Math.min(
        100_000_000,
        Number(refData.demoBalance ?? 0) + params.claim.bonusAmount,
      );
      await updateDoc(doc(db, 'users', refDoc.id), {
        demoBalance: nextBalance,
        todayEarnings: Number(refData.todayEarnings ?? 0) + params.claim.bonusAmount,
        memberCount: Number(refData.memberCount ?? 0) + 1,
        eligibleReferrals: Number(refData.eligibleReferrals ?? 0) + 1,
        updatedAt: serverTimestamp(),
      });

      const txId = `tx_ref_${Date.now()}_${Math.floor(Math.random() * 900 + 100)}`;
      await setDoc(doc(db, 'users', refDoc.id, 'transactions', txId), {
        ownerId: refDoc.id,
        txType: 'reward_claim',
        method: 'রেফারেল বোনাস',
        amount: params.claim.bonusAmount,
        status: 'completed',
        note: `বন্ধু আমন্ত্রণ বোনাস (${params.claim.newUserName})`,
        createdAt: serverTimestamp(),
      });
    }
    return true;
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `referralClaims/${params.claim.newUserId}`);
  }
}

/* ────────────────────── Real-Time Live Chat Support ────────────────────── */

export async function sendSupportMessage(params: {
  threadUserId: string;
  userName: string;
  userPhone?: string;
  senderRole: 'user' | 'admin';
  senderName: string;
  text: string;
}): Promise<void> {
  const cleanText = params.text.trim().slice(0, 600);
  if (!cleanText) return;
  const msgId = `msg_${Date.now()}_${Math.floor(Math.random() * 900 + 100)}`;
  const threadRef = doc(db, 'supportThreads', params.threadUserId);

  try {
    const existingSnap = await getDoc(threadRef);
    const prevUnreadAdmin = existingSnap.exists() ? Number(existingSnap.data().unreadAdmin ?? 0) : 0;
    const prevUnreadUser = existingSnap.exists() ? Number(existingSnap.data().unreadUser ?? 0) : 0;

    await setDoc(threadRef, {
      userId: params.threadUserId,
      userName: params.userName.slice(0, 80) || 'সদস্য',
      userPhone: (params.userPhone ?? (existingSnap.exists() ? String(existingSnap.data().userPhone ?? '') : '')).slice(0, 24),
      lastMessage: cleanText.slice(0, 300),
      lastSender: params.senderRole,
      unreadAdmin: params.senderRole === 'user' ? Math.min(999, prevUnreadAdmin + 1) : 0,
      unreadUser: params.senderRole === 'admin' ? Math.min(999, prevUnreadUser + 1) : 0,
      updatedAt: serverTimestamp(),
    });

    await setDoc(doc(db, 'supportThreads', params.threadUserId, 'messages', msgId), {
      ownerId: params.threadUserId,
      senderRole: params.senderRole,
      senderName: params.senderName.slice(0, 80) || (params.senderRole === 'admin' ? 'অ্যাডমিন সাপোর্ট' : 'সদস্য'),
      text: cleanText,
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `supportThreads/${params.threadUserId}`);
  }
}

export function subscribeSupportMessages(
  threadUserId: string,
  onMessages: (msgs: CloudSupportMessage[]) => void,
): Unsubscribe {
  const q = query(
    collection(db, 'supportThreads', threadUserId, 'messages'),
    orderBy('createdAt', 'asc'),
    limit(100),
  );
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          ownerId: String(data.ownerId ?? threadUserId),
          senderRole: (data.senderRole === 'admin' ? 'admin' : 'user') as 'user' | 'admin',
          senderName: String(data.senderName ?? ''),
          text: String(data.text ?? ''),
          createdAtIso: toIso(data.createdAt),
        };
      });
      onMessages(list);
    },
    () => {
      // Keep UI calm if offline or unauthenticated
    },
  );
}

export function subscribeAllSupportThreads(
  onThreads: (threads: CloudSupportThread[]) => void,
): Unsubscribe {
  const q = query(collection(db, 'supportThreads'), limit(60));
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs
        .map((d) => {
          const data = d.data();
          return {
            userId: d.id,
            userName: String(data.userName ?? 'সদস্য'),
            userPhone: typeof data.userPhone === 'string' && data.userPhone ? data.userPhone : undefined,
            lastMessage: String(data.lastMessage ?? ''),
            lastSender: (data.lastSender === 'admin' ? 'admin' : 'user') as 'user' | 'admin',
            unreadAdmin: Number(data.unreadAdmin ?? 0),
            unreadUser: Number(data.unreadUser ?? 0),
            updatedAtIso: toIso(data.updatedAt),
          };
        })
        .sort((a, b) => b.updatedAtIso.localeCompare(a.updatedAtIso));
      onThreads(list);
    },
    () => {
      // Keep UI calm
    },
  );
}

export async function markThreadRead(threadUserId: string, role: 'user' | 'admin'): Promise<void> {
  try {
    const ref = doc(db, 'supportThreads', threadUserId);
    const snap = await getDoc(ref);
    if (!snap.exists()) return;
    const d = snap.data();
    await updateDoc(ref, {
      userId: threadUserId,
      userName: String(d.userName ?? 'সদস্য'),
      lastMessage: String(d.lastMessage ?? ''),
      lastSender: d.lastSender === 'admin' ? 'admin' : 'user',
      unreadAdmin: role === 'admin' ? 0 : Number(d.unreadAdmin ?? 0),
      unreadUser: role === 'user' ? 0 : Number(d.unreadUser ?? 0),
      updatedAt: serverTimestamp(),
    });
  } catch {
    // ignore
  }
}

/* ────────────────────── Gift Code Redemption ────────────────────── */

export interface CloudGiftCode {
  id: string;
  code: string;
  amount: number;
  maxClaims: number;
  usedCount: number;
  active: boolean;
  note?: string;
  createdAtIso: string;
}

export function normalizeGiftCodeId(raw: string): string {
  return raw.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
}

export async function adminListGiftCodes(): Promise<CloudGiftCode[]> {
  try {
    const snap = await getDocs(query(collection(db, 'giftCodes'), limit(100)));
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          code: String(data.code ?? d.id),
          amount: Number(data.amount ?? 0),
          maxClaims: Number(data.maxClaims ?? 1),
          usedCount: Number(data.usedCount ?? 0),
          active: Boolean(data.active),
          note: typeof data.note === 'string' ? data.note : undefined,
          createdAtIso: toIso(data.createdAt),
        };
      })
      .sort((a, b) => b.createdAtIso.localeCompare(a.createdAtIso));
  } catch {
    return [];
  }
}

export async function adminSaveGiftCode(params: {
  code: string;
  amount: number;
  maxClaims: number;
  active: boolean;
  note?: string;
}): Promise<CloudGiftCode | null> {
  const cleanId = normalizeGiftCodeId(params.code);
  if (cleanId.length < 3) return null;
  const ref = doc(db, 'giftCodes', cleanId);
  const snap = await getDoc(ref);
  if (snap.exists()) {
    const d = snap.data();
    await updateDoc(ref, {
      code: cleanId,
      amount: Math.max(1, Math.round(params.amount)),
      maxClaims: Math.max(1, Math.round(params.maxClaims)),
      usedCount: Number(d.usedCount ?? 0),
      active: params.active,
      ...(params.note ? { note: params.note.slice(0, 120) } : {}),
      updatedAt: serverTimestamp(),
    });
    return {
      id: cleanId,
      code: cleanId,
      amount: Math.max(1, Math.round(params.amount)),
      maxClaims: Math.max(1, Math.round(params.maxClaims)),
      usedCount: Number(d.usedCount ?? 0),
      active: params.active,
      note: params.note,
      createdAtIso: toIso(d.createdAt),
    };
  }
  await setDoc(ref, {
    code: cleanId,
    amount: Math.max(1, Math.round(params.amount)),
    maxClaims: Math.max(1, Math.round(params.maxClaims)),
    usedCount: 0,
    active: params.active,
    ...(params.note ? { note: params.note.slice(0, 120) } : {}),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return {
    id: cleanId,
    code: cleanId,
    amount: Math.max(1, Math.round(params.amount)),
    maxClaims: Math.max(1, Math.round(params.maxClaims)),
    usedCount: 0,
    active: params.active,
    note: params.note,
    createdAtIso: new Date().toISOString(),
  };
}

export async function adminDeleteGiftCode(codeId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'giftCodes', codeId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `giftCodes/${codeId}`);
  }
}

export async function redeemCloudGiftCode(params: {
  uid: string;
  code: string;
  currentBalance: number;
}): Promise<{ ok: boolean; amount?: number; message: string }> {
  const cleanId = normalizeGiftCodeId(params.code);
  if (cleanId.length < 3) {
    return { ok: false, message: 'সঠিক গিফট কোড লিখুন।' };
  }
  const rewardId = `gift_${cleanId}`;
  const claimRef = doc(db, 'users', params.uid, 'claimedRewards', rewardId);
  const existingClaim = await getDoc(claimRef);
  if (existingClaim.exists()) {
    return { ok: false, message: 'আপনি এই গিফট কোডটি আগেই ব্যবহার করেছেন।' };
  }

  const codeRef = doc(db, 'giftCodes', cleanId);
  const codeSnap = await getDoc(codeRef);
  if (!codeSnap.exists()) {
    return { ok: false, message: 'গিফট কোডটি সঠিক নয় বা মেয়াদ শেষ।' };
  }
  const cd = codeSnap.data();
  if (!cd.active) {
    return { ok: false, message: 'এই গিফট কোডটি বর্তমানে বন্ধ আছে।' };
  }
  const used = Number(cd.usedCount ?? 0);
  const max = Number(cd.maxClaims ?? 1);
  if (used >= max) {
    return { ok: false, message: 'এই গিফট কোডের সীমা শেষ হয়ে গেছে।' };
  }
  const amount = Math.max(1, Number(cd.amount ?? 0));

  await updateDoc(codeRef, {
    usedCount: used + 1,
    updatedAt: serverTimestamp(),
  });
  await setDoc(claimRef, {
    ownerId: params.uid,
    rewardId,
    title: `গিফট কোড: ${cleanId}`,
    amount,
    createdAt: serverTimestamp(),
  });
  await updateDoc(doc(db, 'users', params.uid), {
    demoBalance: Math.max(0, Math.min(100_000_000, params.currentBalance + amount)),
    updatedAt: serverTimestamp(),
  });
  await setDoc(doc(db, 'users', params.uid, 'transactions', `tx_gift_${Date.now()}`), {
    ownerId: params.uid,
    txType: 'bonus_claim',
    method: 'Gift Code',
    amount,
    status: 'completed',
    note: `গিফট কোড রিডিম: ${cleanId}`,
    createdAt: serverTimestamp(),
  });

  return { ok: true, amount, message: `অভিনন্দন! ৳ ${amount} বোনাস যুক্ত হয়েছে।` };
}

export async function claimCloudVipReward(params: {
  uid: string;
  level: number;
  amount: number;
  currentBalance: number;
  nextTier: UserTier;
}): Promise<void> {
  const rewardId = `vip_lvl_${params.level}`;
  await setDoc(doc(db, 'users', params.uid, 'claimedRewards', rewardId), {
    ownerId: params.uid,
    rewardId,
    title: `VIP${params.level} লেভেল আপ পুরস্কার`,
    amount: params.amount,
    createdAt: serverTimestamp(),
  });
  await updateDoc(doc(db, 'users', params.uid), {
    demoBalance: Math.max(0, Math.min(100_000_000, params.currentBalance + params.amount)),
    tier: params.nextTier,
    updatedAt: serverTimestamp(),
  });
  await setDoc(doc(db, 'users', params.uid, 'transactions', `tx_vip_${Date.now()}`), {
    ownerId: params.uid,
    txType: 'reward_claim',
    method: `VIP${params.level}`,
    amount: params.amount,
    status: 'completed',
    note: `VIP${params.level} লেভেল আপ বোনাস`,
    createdAt: serverTimestamp(),
  });
}

export async function claimCloudMonthlyReward(params: {
  uid: string;
  rewardId: string;
  title: string;
  amount: number;
  currentBalance: number;
}): Promise<void> {
  await setDoc(doc(db, 'users', params.uid, 'claimedRewards', params.rewardId), {
    ownerId: params.uid,
    rewardId: params.rewardId,
    title: params.title.slice(0, 80),
    amount: params.amount,
    createdAt: serverTimestamp(),
  });
  await updateDoc(doc(db, 'users', params.uid), {
    demoBalance: Math.max(0, Math.min(100_000_000, params.currentBalance + params.amount)),
    updatedAt: serverTimestamp(),
  });
  await setDoc(doc(db, 'users', params.uid, 'transactions', `tx_rd_${Date.now()}`), {
    ownerId: params.uid,
    txType: 'reward_claim',
    method: 'Reward Day',
    amount: params.amount,
    status: 'completed',
    note: params.title.slice(0, 120),
    createdAt: serverTimestamp(),
  });
}

/* ────────────────────── Free Fire Tournaments ────────────────────── */

export interface CloudFfTournament {
  id: string;
  title: string;
  mode: 'Solo' | 'Duo' | 'Squad';
  mapName: string;
  entryFee: number;
  prizePool: number;
  maxSlots: number;
  joinedCount: number;
  startTime: string;
  status: 'open' | 'live' | 'completed';
  roomId?: string;
  roomPass?: string;
  winnerUid?: string;
  winnerIgn?: string;
  winnerPrize?: number;
  createdAtIso: string;
}

export interface CloudFfRegistration {
  id: string;
  ownerId: string;
  ownerName: string;
  tournamentId: string;
  ffUid: string;
  ffIgn: string;
  createdAtIso: string;
}

export async function loadFfTournaments(): Promise<CloudFfTournament[]> {
  try {
    const snap = await getDocs(query(collection(db, 'ffTournaments'), limit(50)));
    return snap.docs
      .map((d) => {
        const data = d.data();
        const mode = data.mode === 'Duo' || data.mode === 'Squad' ? data.mode : 'Solo';
        const status = data.status === 'live' || data.status === 'completed' ? data.status : 'open';
        return {
          id: d.id,
          title: String(data.title ?? 'Free Fire Cup'),
          mode: mode as 'Solo' | 'Duo' | 'Squad',
          mapName: String(data.mapName ?? 'Bermuda'),
          entryFee: Number(data.entryFee ?? 0),
          prizePool: Number(data.prizePool ?? 0),
          maxSlots: Number(data.maxSlots ?? 48),
          joinedCount: Number(data.joinedCount ?? 0),
          startTime: String(data.startTime ?? ''),
          status: status as 'open' | 'live' | 'completed',
          roomId: typeof data.roomId === 'string' && data.roomId ? data.roomId : undefined,
          roomPass: typeof data.roomPass === 'string' && data.roomPass ? data.roomPass : undefined,
          winnerUid: typeof data.winnerUid === 'string' && data.winnerUid ? data.winnerUid : undefined,
          winnerIgn: typeof data.winnerIgn === 'string' && data.winnerIgn ? data.winnerIgn : undefined,
          winnerPrize: typeof data.winnerPrize === 'number' ? data.winnerPrize : undefined,
          createdAtIso: toIso(data.createdAt),
        };
      })
      .sort((a, b) => b.createdAtIso.localeCompare(a.createdAtIso));
  } catch {
    return [];
  }
}

export async function adminSaveFfTournament(t: Omit<CloudFfTournament, 'createdAtIso'>): Promise<void> {
  const ref = doc(db, 'ffTournaments', t.id);
  const snap = await getDoc(ref);
  const base: Record<string, unknown> = {
    title: t.title.slice(0, 100),
    mode: t.mode,
    mapName: t.mapName.slice(0, 40),
    entryFee: Math.max(0, Math.round(t.entryFee)),
    prizePool: Math.max(0, Math.round(t.prizePool)),
    maxSlots: Math.max(2, Math.min(200, Math.round(t.maxSlots))),
    joinedCount: Math.max(0, Math.round(t.joinedCount)),
    startTime: t.startTime.slice(0, 60),
    status: t.status,
    ...(t.roomId ? { roomId: t.roomId.slice(0, 40) } : {}),
    ...(t.roomPass ? { roomPass: t.roomPass.slice(0, 40) } : {}),
    ...(t.winnerUid ? { winnerUid: t.winnerUid.slice(0, 128) } : {}),
    ...(t.winnerIgn ? { winnerIgn: t.winnerIgn.slice(0, 60) } : {}),
    ...(t.winnerPrize !== undefined ? { winnerPrize: Math.max(0, Math.round(t.winnerPrize)) } : {}),
    updatedAt: serverTimestamp(),
  };
  if (snap.exists()) {
    await updateDoc(ref, base);
  } else {
    await setDoc(ref, { ...base, createdAt: serverTimestamp() });
  }
}

export async function adminAwardFfWinner(params: {
  tournament: CloudFfTournament;
  winnerUid: string;
  winnerIgn: string;
  prizeAmount: number;
}): Promise<void> {
  const safePrize = Math.max(0, Math.round(params.prizeAmount));
  await updateDoc(doc(db, 'ffTournaments', params.tournament.id), {
    status: 'completed',
    winnerUid: params.winnerUid.slice(0, 128),
    winnerIgn: params.winnerIgn.slice(0, 60),
    winnerPrize: safePrize,
    updatedAt: serverTimestamp(),
  });

  if (safePrize > 0 && params.winnerUid) {
    const userRef = doc(db, 'users', params.winnerUid);
    const uSnap = await getDoc(userRef);
    if (uSnap.exists()) {
      const current = Number(uSnap.data().demoBalance ?? 0);
      await updateDoc(userRef, {
        demoBalance: Math.max(0, Math.min(100_000_000, current + safePrize)),
        updatedAt: serverTimestamp(),
      });
      await setDoc(doc(db, 'users', params.winnerUid, 'transactions', `tx_ffwin_${Date.now()}`), {
        ownerId: params.winnerUid,
        txType: 'reward_claim',
        method: 'Free Fire Cup',
        amount: safePrize,
        status: 'completed',
        note: `টুর্নামেন্ট বিজয়ী পুরস্কার: ${params.tournament.title} (${params.winnerIgn})`,
        createdAt: serverTimestamp(),
      });
    }
  }
}

export async function adminDeleteFfTournament(tourId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'ffTournaments', tourId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `ffTournaments/${tourId}`);
  }
}

export async function registerFfTournament(params: {
  uid: string;
  ownerName: string;
  tournament: CloudFfTournament;
  ffUid: string;
  ffIgn: string;
}): Promise<void> {
  const regId = `${params.tournament.id}_${params.uid}`;
  await setDoc(doc(db, 'ffRegistrations', regId), {
    ownerId: params.uid,
    ownerName: params.ownerName.slice(0, 80),
    tournamentId: params.tournament.id,
    ffUid: params.ffUid.trim().slice(0, 30),
    ffIgn: params.ffIgn.trim().slice(0, 50),
    createdAt: serverTimestamp(),
  });
  await updateDoc(doc(db, 'ffTournaments', params.tournament.id), {
    joinedCount: params.tournament.joinedCount + 1,
    updatedAt: serverTimestamp(),
  });
}

export async function loadUserFfRegistrations(uid: string): Promise<CloudFfRegistration[]> {
  try {
    const snap = await getDocs(
      query(collection(db, 'ffRegistrations'), where('ownerId', '==', uid), limit(50)),
    );
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        ownerId: String(data.ownerId ?? uid),
        ownerName: String(data.ownerName ?? ''),
        tournamentId: String(data.tournamentId ?? ''),
        ffUid: String(data.ffUid ?? ''),
        ffIgn: String(data.ffIgn ?? ''),
        createdAtIso: toIso(data.createdAt),
      };
    });
  } catch {
    return [];
  }
}

export async function adminListAllFfRegistrations(): Promise<CloudFfRegistration[]> {
  try {
    const snap = await getDocs(query(collection(db, 'ffRegistrations'), limit(150)));
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          ownerId: String(data.ownerId ?? ''),
          ownerName: String(data.ownerName ?? ''),
          tournamentId: String(data.tournamentId ?? ''),
          ffUid: String(data.ffUid ?? ''),
          ffIgn: String(data.ffIgn ?? ''),
          createdAtIso: toIso(data.createdAt),
        };
      })
      .sort((a, b) => b.createdAtIso.localeCompare(a.createdAtIso));
  } catch {
    return [];
  }
}

/* ────────────────────── User Feedback / Complaints ────────────────────── */

export interface CloudFeedback {
  id: string;
  ownerId: string;
  ownerName: string;
  category: string;
  message: string;
  attachmentName?: string;
  status: 'pending' | 'reviewed';
  createdAtIso: string;
}

export async function submitCloudFeedback(params: {
  ownerId: string;
  ownerName: string;
  category: string;
  message: string;
  attachmentName?: string;
}): Promise<CloudFeedback> {
  const id = `fb_${Date.now()}_${Math.floor(Math.random() * 900 + 100)}`;
  const docData: Record<string, unknown> = {
    ownerId: params.ownerId,
    ownerName: params.ownerName.slice(0, 80) || 'সদস্য',
    category: params.category.slice(0, 60),
    message: params.message.slice(0, 500),
    status: 'pending',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  if (params.attachmentName) docData.attachmentName = params.attachmentName.slice(0, 160);
  await setDoc(doc(db, 'feedbacks', id), docData);
  return {
    id,
    ownerId: params.ownerId,
    ownerName: params.ownerName,
    category: params.category,
    message: params.message,
    attachmentName: params.attachmentName,
    status: 'pending',
    createdAtIso: new Date().toISOString(),
  };
}

export async function adminListFeedbacks(): Promise<CloudFeedback[]> {
  try {
    const snap = await getDocs(query(collection(db, 'feedbacks'), limit(100)));
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          ownerId: String(data.ownerId ?? ''),
          ownerName: String(data.ownerName ?? 'সদস্য'),
          category: String(data.category ?? ''),
          message: String(data.message ?? ''),
          attachmentName: typeof data.attachmentName === 'string' ? data.attachmentName : undefined,
          status: (data.status === 'reviewed' ? 'reviewed' : 'pending') as 'pending' | 'reviewed',
          createdAtIso: toIso(data.createdAt),
        };
      })
      .sort((a, b) => b.createdAtIso.localeCompare(a.createdAtIso));
  } catch {
    return [];
  }
}

export async function adminMarkFeedbackReviewed(fbId: string): Promise<void> {
  try {
    await updateDoc(doc(db, 'feedbacks', fbId), {
      status: 'reviewed',
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `feedbacks/${fbId}`);
  }
}

export async function adminDeleteFeedback(fbId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'feedbacks', fbId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `feedbacks/${fbId}`);
  }
}

/* ────────────────────── Latest Winners Feed ────────────────────── */

export interface CloudLatestWinner {
  id: string;
  maskedName: string;
  gameTitle: string;
  amount: number;
  imageUrl?: string;
  createdAtIso: string;
}

export async function loadLatestWinners(): Promise<CloudLatestWinner[]> {
  try {
    const snap = await getDocs(query(collection(db, 'latestWinners'), limit(40)));
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          maskedName: String(data.maskedName ?? '****000'),
          gameTitle: String(data.gameTitle ?? 'Kotipoti Game'),
          amount: Math.max(0, Number(data.amount ?? 0)),
          imageUrl: typeof data.imageUrl === 'string' && data.imageUrl ? data.imageUrl : undefined,
          createdAtIso: toIso(data.createdAt),
        };
      })
      .sort((a, b) => b.createdAtIso.localeCompare(a.createdAtIso));
  } catch {
    return [];
  }
}

export async function adminSaveLatestWinner(input: {
  id?: string;
  maskedName: string;
  gameTitle: string;
  amount: number;
  imageUrl?: string;
}): Promise<CloudLatestWinner> {
  const id = sanitizeId(input.id || `win_${Date.now()}_${Math.floor(Math.random() * 900 + 100)}`);
  const safeData: Record<string, unknown> = {
    maskedName: input.maskedName.trim().slice(0, 40) || '****000',
    gameTitle: input.gameTitle.trim().slice(0, 80) || 'Boxing King',
    amount: Math.max(1, Math.round(Number(input.amount) || 500)),
    createdAt: serverTimestamp(),
  };
  if (input.imageUrl?.trim()) safeData.imageUrl = input.imageUrl.trim().slice(0, 400);
  await setDoc(doc(db, 'latestWinners', id), safeData);
  return {
    id,
    maskedName: String(safeData.maskedName),
    gameTitle: String(safeData.gameTitle),
    amount: Number(safeData.amount),
    imageUrl: input.imageUrl?.trim() || undefined,
    createdAtIso: new Date().toISOString(),
  };
}

export async function adminDeleteLatestWinner(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'latestWinners', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `latestWinners/${id}`);
  }
}


