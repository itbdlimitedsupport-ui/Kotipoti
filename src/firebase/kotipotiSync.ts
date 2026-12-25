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
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Timestamp,
  type Unsubscribe,
} from 'firebase/firestore';
import { DEFAULT_APP_SETTINGS, type BannerActionType, type BannerItem } from '../data/kotipotiData';
import type { WalletChannelType } from '../utils/kotipotiFormat';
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

export interface CloudSportsMatch {
  id: string;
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

export async function loadAppSettings(): Promise<CloudAppSettings> {
  try {
    const snap = await getDoc(doc(db, 'appSettings', 'global'));
    if (!snap.exists()) return { ...DEFAULT_APP_SETTINGS };
    const d = snap.data();
    return {
      appTitle: String(d.appTitle ?? DEFAULT_APP_SETTINGS.appTitle),
      announcement: String(d.announcement ?? DEFAULT_APP_SETTINGS.announcement),
      bkashNumber: String(d.bkashNumber ?? DEFAULT_APP_SETTINGS.bkashNumber),
      nagadNumber: String(d.nagadNumber ?? DEFAULT_APP_SETTINGS.nagadNumber),
      rocketNumber: String(d.rocketNumber ?? DEFAULT_APP_SETTINGS.rocketNumber),
      upayNumber: String(d.upayNumber ?? DEFAULT_APP_SETTINGS.upayNumber),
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
    };
  } catch {
    return { ...DEFAULT_APP_SETTINGS };
  }
}

export async function saveAppSettings(settings: CloudAppSettings): Promise<void> {
  const path = 'appSettings/global';
  try {
    await setDoc(doc(db, 'appSettings', 'global'), {
      appTitle: settings.appTitle.slice(0, 60) || 'কোটিপতি',
      announcement: settings.announcement.slice(0, 240),
      bkashNumber: settings.bkashNumber.slice(0, 32),
      nagadNumber: settings.nagadNumber.slice(0, 32),
      rocketNumber: settings.rocketNumber.slice(0, 32),
      upayNumber: settings.upayNumber.slice(0, 32),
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
  patch: { email?: string; phone?: string; boundWalletMethod?: string; boundWalletNumber?: string },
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
}): Promise<CloudWalletRequest> {
  const reqId = `req_${Date.now()}_${Math.floor(Math.random() * 900 + 100)}`;
  const path = `walletRequests/${reqId}`;
  const safeBonus = Math.max(0, Math.min(10_000_000, Math.round(Number(params.bonusAmount) || 0)));
  const safeTurnover = Math.max(0, Math.min(100_000_000, Math.round(Number(params.turnoverAdded) || 0)));
  try {
    await setDoc(doc(db, 'walletRequests', reqId), {
      ownerId: params.ownerId,
      ownerName: params.ownerName.slice(0, 80),
      requestType: params.requestType,
      method: params.method.slice(0, 40),
      accountNumber: (params.accountNumber ?? '').slice(0, 32),
      trxId: (params.trxId ?? '').slice(0, 64),
      amount: Math.max(1, Math.min(10_000_000, params.amount)),
      wantsBonus: Boolean(params.wantsBonus),
      bonusAmount: safeBonus,
      turnoverAdded: safeTurnover,
      status: 'pending',
      adminNote: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    const txId = `tx_${Date.now()}_${Math.floor(Math.random() * 900 + 100)}`;
    await setDoc(doc(db, 'users', params.ownerId, 'transactions', txId), {
      ownerId: params.ownerId,
      txType: params.requestType === 'deposit' ? 'deposit_request' : 'withdraw_request',
      method: params.method.slice(0, 40),
      amount: Math.max(1, Math.min(10_000_000, params.amount)),
      status: 'pending',
      note:
        params.requestType === 'deposit'
          ? `ডিপোজিট রিকোয়েস্ট (TrxID: ${params.trxId || 'N/A'})${safeBonus > 0 ? ` + বোনাস ৳${safeBonus}` : ''}`
          : `উত্তোলন রিকোয়েস্ট (${params.accountNumber || 'N/A'})`,
      createdAt: serverTimestamp(),
    });

    const now = new Date().toISOString();
    return {
      id: reqId,
      ownerId: params.ownerId,
      ownerName: params.ownerName,
      requestType: params.requestType,
      method: params.method,
      accountNumber: params.accountNumber,
      trxId: params.trxId,
      amount: params.amount,
      wantsBonus: Boolean(params.wantsBonus),
      bonusAmount: safeBonus,
      turnoverAdded: safeTurnover,
      status: 'pending',
      createdAtIso: now,
      updatedAtIso: now,
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function recordCloudPlayRound(params: {
  uid: string;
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
  const playId = `play_${Date.now()}_${Math.floor(Math.random() * 900 + 100)}`;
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
}): Promise<void> {
  const reqPath = `walletRequests/${params.request.id}`;
  try {
    await updateDoc(doc(db, 'walletRequests', params.request.id), {
      status: params.decision,
      adminNote: (params.adminNote ?? '').slice(0, 160),
      updatedAt: serverTimestamp(),
    });

    if (params.decision === 'approved') {
      const userRef = doc(db, 'users', params.request.ownerId);
      const userSnap = await getDoc(userRef);
      const bonusAmount =
        params.request.requestType === 'deposit' && params.request.wantsBonus
          ? Math.max(0, Number(params.request.bonusAmount ?? 0))
          : 0;
      const turnoverAdded =
        params.request.requestType === 'deposit' && bonusAmount > 0
          ? Math.max(0, Number(params.request.turnoverAdded ?? 0))
          : 0;

      if (userSnap.exists()) {
        const ud = userSnap.data();
        const current = Number(ud.demoBalance ?? 0);
        const alreadyUsed = Boolean(ud.hasUsedFirstDepositBonus);
        const appliedBonus = alreadyUsed ? 0 : bonusAmount;
        const appliedTurnover =
          params.request.requestType === 'deposit'
            ? appliedBonus > 0
              ? Math.max(params.request.amount, turnoverAdded)
              : Math.max(0, params.request.amount)
            : 0;
        const delta =
          params.request.requestType === 'deposit'
            ? params.request.amount + appliedBonus
            : -params.request.amount;
        const nextBalance = Math.max(0, Math.min(100_000_000, current + delta));
        const userPatch: Record<string, unknown> = {
          demoBalance: nextBalance,
          updatedAt: serverTimestamp(),
        };
        if (appliedTurnover > 0) {
          userPatch.turnoverRequired = Math.max(0, Number(ud.turnoverRequired ?? 0) + appliedTurnover);
        }
        if (appliedBonus > 0) {
          userPatch.hasUsedFirstDepositBonus = true;
        }
        await updateDoc(userRef, userPatch);
      }

      const txId = `tx_adm_${Date.now()}_${Math.floor(Math.random() * 900 + 100)}`;
      await setDoc(doc(db, 'users', params.request.ownerId, 'transactions', txId), {
        ownerId: params.request.ownerId,
        txType: params.request.requestType === 'deposit' ? 'deposit_request' : 'withdraw_request',
        method: params.request.method.slice(0, 40),
        amount: params.request.amount + bonusAmount,
        status: 'completed',
        note:
          params.request.requestType === 'deposit'
            ? `অ্যাডমিন অনুমোদিত ডিপোজিট (${params.request.method})${bonusAmount > 0 ? ` + বোনাস ৳${bonusAmount} (টার্নওভার ৳${turnoverAdded})` : ''}`
            : `অ্যাডমিন অনুমোদিত উত্তোলন (${params.request.method})`,
        createdAt: serverTimestamp(),
      });
    }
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

export async function loadSportsMatches(): Promise<CloudSportsMatch[]> {
  try {
    const q = query(collection(db, 'sportsMatches'), limit(60));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          sport: (data.sport === 'cricket' ? 'cricket' : 'football') as 'cricket' | 'football',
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
  const base = {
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
    updatedAt: serverTimestamp(),
  };
  if (snap.exists()) {
    await updateDoc(ref, base);
  } else {
    await setDoc(ref, { ...base, createdAt: serverTimestamp() });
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

