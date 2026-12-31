export type KotipotiCategory =
  | 'hot'
  | 'slots'
  | 'fishing'
  | 'arcade'
  | 'lottery'
  | 'crash'
  | 'live'
  | 'poker'
  | 'sports';

export type PlayableGameId =
  // Existing 8
  | 'wingo'
  | 'd5'
  | 'k3'
  | 'super-elements'
  | 'queen-inca'
  | 'crash'
  | 'crazy-wheel'
  | 'player-banker'
  // 7 New Slots
  | 'caishen-fortune'
  | 'fortune-garuda'
  | 'money-coming'
  | 'golden-dragon'
  | 'mahjong-ways'
  | 'olympus-thunder'
  | 'bng-sun-egypt'
  // 4 New Mines / Vaults
  | 'mines-classic'
  | 'gold-vault'
  | 'gem-hunter'
  | 'pirate-chest'
  // 3 New Plinko Drops
  | 'plinko-gold'
  | 'neon-drop'
  | 'ruby-cascade'
  // 4 New Instant Flip / Card Tables
  | 'heads-tails'
  | 'hi-lo-royal'
  | 'dragon-tiger'
  | 'andar-bahar'
  // 4 New Skill / Limbo / Dice / Tower / Penalty
  | 'lucky-dice'
  | 'limbo-rocket'
  | 'royal-tower'
  | 'penalty-kick'
  // 4 New Scratch / Roulette / Keno / Color Blast
  | 'lucky-scratch'
  | 'mega-roulette'
  | 'number-keno'
  | 'color-blast'
  // Turn 10 New Games (VIP Aviator, 7 Up Down, Fishing, Poker, Bingo)
  | 'vip-aviator'
  | 'seven-up-down'
  | 'happy-fishing'
  | 'mega-fishing'
  | 'ocean-king'
  | 'texas-poker'
  | 'bingo-lottery'
  // Turn 11 New Games (Ludo, Carrom, TRX WinGo, Moto Racing, Video WinGo)
  | 'ludo-boss'
  | 'carrom-challenge'
  | 'trx-wingo'
  | 'moto-racing'
  | 'video-wingo'
  // Turn 12 New Games (Wild Bounty Showdown + 4 Fishing Games)
  | 'wild-bounty'
  | 'bombing-fishing'
  | 'golden-mermaid'
  | 'dragon-reef'
  | 'royal-shark'
  // Turn 13 New Games (Boxing King, Mega Ace, Ice Fishing Live, BTi Sports)
  | 'boxing-king'
  | 'mega-ace'
  | 'ice-fishing'
  | 'bti-sports'
  // Turn 16 Candlestick Trading Game
  | 'trading-pro';

export interface KotipotiModuleItem {
  id: string;
  titleBn: string;
  titleEn: string;
  provider: string;
  category: KotipotiCategory;
  badge?: string;
  image?: string;
  accentFrom: string;
  accentTo: string;
  iconKey:
    | 'crown'
    | 'plane'
    | 'sparkles'
    | 'flame'
    | 'swords'
    | 'coins'
    | 'trophy'
    | 'fish'
    | 'dice'
    | 'ticket';
  descriptionBn: string;
  rtpNote: string;
  isSportsHub?: boolean;
  isDrawStudio?: boolean;
  isFreeGamesCatalog?: boolean;
  isFreeFireHub?: boolean;
  gameId?: PlayableGameId;
}

export type BannerActionType = 'deposit' | 'rewards' | 'games' | 'sports' | 'promotions';

export interface BannerItem {
  id: string;
  title: string;
  imageUrl: string;
  action: BannerActionType;
  active: boolean;
  sortOrder: number;
}

export interface WalletMethod {
  id: 'bkash' | 'nagad' | 'rocket' | 'upay';
  name: string;
  shortLabel: string;
  accent: string;
  badgeImg?: string;
}

export const KOTIPOTI_ASSETS = {
  logo: '/assets/aistudio/1797954105010_2b6b0f4b.jpg',
  splash: '/assets/aistudio/1797953533049_d7b6c6c9.jpg',
  authRef: '/assets/aistudio/1797953666542_06074746.jpg',
  superElements: '/assets/aistudio/FC0045_c236f1d7.png',
  queenInca: '/assets/aistudio/22103_a540b0b7.webp',
  crazyWheel: '/assets/aistudio/EG4147_a1f8f3bf.png',
  playerBanker: '/assets/aistudio/EG4131_53f5c1a5.png',
  bkashBadge: '/assets/aistudio/BN_2_20240312225413337_70438f87.png',
  nagadBadge: '/assets/aistudio/BN_2_20240312230148421_510638c6.png',
  aviatorCard: '/assets/aistudio/images__2__a786a2d6.jpeg',
  // New Turn 8 attached studio & slot artwork
  pgSoft: '/assets/aistudio/images__7__c0ff2007.jpeg',
  jiliCaishen: '/assets/aistudio/images__5__61896536.jpeg',
  fortuneGaruda: '/assets/aistudio/images__6__752d4202.jpeg',
  bngLogo: '/assets/aistudio/images__8__91ca460b.jpeg',
  moneyComing: '/assets/aistudio/images__4__8b71426c.jpeg',
  // Turn 9 attached Kotipoti promo banners (3:1 wide)
  bannerRewardDays: '/assets/aistudio/1798130610496_9f2b6699.jpg',
  bannerMemberDay: '/assets/aistudio/1798130654020_9ed80d3f.jpg',
  bannerFirstDeposit68: '/assets/aistudio/1798130622139_72b275de.jpg',
  bannerShareLink: '/assets/aistudio/1798130578593_3ac7c800.jpg',
  bannerEmergencyFund: '/assets/aistudio/1798130549053_b60baf56.jpg',
  // Turn 11 attached wallet logos, game posters & lottery cards
  rocketBadge: '/assets/aistudio/images__1__854223a5.png',
  upayBadge: '/assets/aistudio/images__2__f382f77e.png',
  ludoArt: '/assets/aistudio/images__9__350b113b.jpeg',
  carromArt: '/assets/aistudio/images__13__774dd7e5.jpeg',
  freeFireArt: '/assets/aistudio/images__14__8372e4f5.jpeg',
  crazyTimeLogo: '/assets/aistudio/images__11__0756125b.jpeg',
  crazyTimeWheel: '/assets/aistudio/images__10__d1bd6f38.jpeg',
  crazyTimeStudio: '/assets/aistudio/images__12__82acfbb7.jpeg',
  wingoArt: '/assets/aistudio/lotterycategory_20250415114248tlog_ebadc5c3.png',
  k3Art: '/assets/aistudio/lotterycategory_20250415114258uedt_18fd730a.png',
  trxWingoArt: '/assets/aistudio/lotterycategory_20250415114312vgt7_ae1601d3.png',
  motoRacingArt: '/assets/aistudio/lotterycategory_202504301652585yn2_47d74580.png',
  videoWingoArt: '/assets/aistudio/lotterycategory_202506111130281719_1722d856.png',
  wildBountyPoster: '/assets/aistudio/Screenshot_20261226-010635_686be586.png',
  boxingKingPoster: '/assets/aistudio/images__15__7f922c8d.jpeg',
  megaAcePoster: '/assets/aistudio/images__16__f4c2fc10.jpeg',
  iceFishingWheel: '/assets/aistudio/Screenshot_20261226-200648_69978c8f.png',
  tradingPoster: '/assets/aistudio/maxim-hopman-fiXLQXAhCfk-unsplash_c865c225.jpg',
  footballHero: '/src/assets/images/hero_football_stadium_1797877246165.jpg',
  cricketHero: '/src/assets/images/hero_cricket_ground_1797877244965.jpg',
  drawBackdrop: '/src/assets/images/draw_studio_backdrop_1797877245538.jpg',
};

export const CATEGORIES: { id: KotipotiCategory; labelBn: string; labelEn: string }[] = [
  { id: 'hot', labelBn: 'গরম', labelEn: 'Hot' },
  { id: 'slots', labelBn: 'স্লট', labelEn: 'Slots' },
  { id: 'fishing', labelBn: 'ফিশিং', labelEn: 'Fishing' },
  { id: 'live', labelBn: 'লাইভ', labelEn: 'Live' },
  { id: 'sports', labelBn: 'স্পোর্টস', labelEn: 'Sports' },
  { id: 'poker', labelBn: 'পোকার', labelEn: 'Poker' },
  { id: 'crash', labelBn: 'ক্রাশ', labelEn: 'Crash' },
  { id: 'lottery', labelBn: 'লটারি', labelEn: 'Lottery' },
  { id: 'arcade', labelBn: 'আর্কেড', labelEn: 'Arcade' },
];

export const DEFAULT_BANNERS: BannerItem[] = [
  {
    id: 'banner_first_deposit_68',
    title: 'আপনার প্রথম ডিপোজিটে ৬৮% বোনাস পান!',
    imageUrl: KOTIPOTI_ASSETS.bannerFirstDeposit68,
    action: 'deposit',
    active: true,
    sortOrder: 1,
  },
  {
    id: 'banner_reward_days',
    title: 'প্রতি মাসের ৮, ১৮ এবং ২৮ তারিখ পুরস্কার দিবস!',
    imageUrl: KOTIPOTI_ASSETS.bannerRewardDays,
    action: 'promotions',
    active: true,
    sortOrder: 2,
  },
  {
    id: 'banner_member_day',
    title: 'প্রতি মাসের ৩ তারিখ শুধুমাত্র সদস্যদের জন্য নির্ধারিত দিন!',
    imageUrl: KOTIPOTI_ASSETS.bannerMemberDay,
    action: 'games',
    active: true,
    sortOrder: 3,
  },
  {
    id: 'banner_share_link',
    title: 'আপনার অনন্য লিঙ্কটি শেয়ার করুন — কোটিপতি হয়ে যান!',
    imageUrl: KOTIPOTI_ASSETS.bannerShareLink,
    action: 'rewards',
    active: true,
    sortOrder: 4,
  },
  {
    id: 'banner_emergency_fund',
    title: 'জরুরি তহবিল, আপনার ক্ষতি পুষিয়ে নিতে সাহায্য করবে!',
    imageUrl: KOTIPOTI_ASSETS.bannerEmergencyFund,
    action: 'promotions',
    active: true,
    sortOrder: 5,
  },
];

export const MODULE_ITEMS: KotipotiModuleItem[] = [
  // ── Turn 13 Spotlight Games (Boxing King, Mega Ace, Ice Fishing Live, BTi Sports) ──
  {
    id: 'game-boxing-king',
    titleBn: 'বক্সিং কিং (Boxing King)',
    titleEn: 'Boxing King',
    provider: 'JILI',
    category: 'slots',
    badge: 'HOT',
    image: KOTIPOTI_ASSETS.boxingKingPoster,
    accentFrom: '#581C87',
    accentTo: '#991B1B',
    iconKey: 'flame',
    descriptionBn: '৫×৫ ক্যাসকেডিং স্লট, WILD চ্যাম্পিয়নশিপ বেল্ট, SCATTER Bell ফ্রি স্পিন ও কম্বো মাল্টিপ্লায়ার!',
    rtpNote: 'ক্যাসকেডিং ৫×৫ স্লট',
    gameId: 'boxing-king',
  },
  {
    id: 'game-mega-ace',
    titleBn: 'মেগা এস (Mega Ace)',
    titleEn: 'Mega Ace',
    provider: 'JILI',
    category: 'slots',
    badge: 'NEW',
    image: KOTIPOTI_ASSETS.megaAcePoster,
    accentFrom: '#0F766E',
    accentTo: '#042F2E',
    iconKey: 'crown',
    descriptionBn: '9000 WAYS ৬-রিল কার্ড স্লট, গোল্ডেন কার্ড → WILD জোকার ও EX ×2×3×4×5 মাল্টিপ্লায়ার!',
    rtpNote: '9000 WAYS ক্যাসকেডিং কার্ড',
    gameId: 'mega-ace',
  },
  {
    id: 'game-ice-fishing',
    titleBn: 'আইস ফিশিং লাইভ',
    titleEn: 'Ice Fishing Live',
    provider: 'Live Studio',
    category: 'live',
    badge: 'LIVE',
    image: KOTIPOTI_ASSETS.iceFishingWheel,
    accentFrom: '#0284C7',
    accentTo: '#0C4A6E',
    iconKey: 'fish',
    descriptionBn: '৫৩-সেগমেন্ট আর্কটিক হুইল, 1:1 লিফ বেট ও ৫০০× পর্যন্ত LIL BLUES / BIG ORANGES / HUGE REDS বোনাস!',
    rtpNote: 'লাইভ হুইল গেম',
    gameId: 'ice-fishing',
  },
  {
    id: 'mod-bti-sports',
    titleBn: 'BTi স্পোর্টস (লাইভ)',
    titleEn: 'BTi Sports',
    provider: 'BTi',
    category: 'sports',
    badge: 'BTi',
    accentFrom: '#1E293B',
    accentTo: '#065F46',
    iconKey: 'trophy',
    descriptionBn: '১০০% অ্যাডমিন নিয়ন্ত্রিত ক্রিকেট, ফুটবল, বাস্কেটবল, টেবিল টেনিস ও আইস হকি মার্কেট!',
    rtpNote: 'Admin Controlled Sports Hub',
    isSportsHub: true,
  },
  {
    id: 'game-trading-pro',
    titleBn: 'ট্রেডিং গেম (Buy/Sell)',
    titleEn: 'Trading Pro',
    provider: 'Trading Studio',
    category: 'crash',
    badge: 'LIVE',
    image: KOTIPOTI_ASSETS.tradingPoster,
    accentFrom: '#064E3B',
    accentTo: '#02050A',
    iconKey: 'coins',
    descriptionBn: 'লাইভ ক্যান্ডেলস্টিক চার্ট (MA7/14/25), BTC/ETH/Gold/EUR জোড়ায় Buy বা Sell ট্রেড করে ১.৮৮× পর্যন্ত জিতুন!',
    rtpNote: 'লাইভ Buy / Sell ট্রেডিং',
    gameId: 'trading-pro',
  },
  // ── Turn 11 Spotlight Games (Ludo, Carrom, Free Fire Tournament, Lottery Suite) ──
  {
    id: 'game-ludo-boss',
    titleBn: 'লুডু বস (Ludo)',
    titleEn: 'Ludo Boss',
    provider: 'Board Classic',
    category: 'arcade',
    badge: 'নতুন',
    image: KOTIPOTI_ASSETS.ludoArt,
    accentFrom: '#DC2626',
    accentTo: '#166534',
    iconKey: 'dice',
    descriptionBn: 'রিয়েল লুডু বোর্ডে ডাইস ঘুরিয়ে AI প্রতিপক্ষকে হারিয়ে জিতে নিন ভার্চুয়াল পয়েন্ট!',
    rtpNote: 'ফ্রি-টু-প্লে লুডু বোর্ড',
    gameId: 'ludo-boss',
  },
  {
    id: 'game-carrom',
    titleBn: 'ক্যারম চ্যালেঞ্জ',
    titleEn: 'Carrom Challenge',
    provider: 'Board Physics',
    category: 'arcade',
    badge: 'নতুন',
    image: KOTIPOTI_ASSETS.carromArt,
    accentFrom: '#991B1B',
    accentTo: '#451A03',
    iconKey: 'trophy',
    descriptionBn: 'আঙুল দিয়ে স্ট্রাইকার টেনে লাল কুইন ও গুটি পকেটে ফেলুন — ক্যানভাস ফিজিক্স ক্যারম!',
    rtpNote: 'ফ্রি-টু-প্লে ক্যারম',
    gameId: 'carrom-challenge',
  },
  {
    id: 'hub-free-fire',
    titleBn: 'ফ্রি ফায়ার টুর্নামেন্ট',
    titleEn: 'Free Fire Cup',
    provider: 'BD Esports Hub',
    category: 'sports',
    badge: 'টুর্নামেন্ট',
    image: KOTIPOTI_ASSETS.freeFireArt,
    accentFrom: '#047857',
    accentTo: '#0F172A',
    iconKey: 'swords',
    descriptionBn: 'বাংলাদেশ ক্যাম্পাস ও স্কোয়াড ফ্রি ফায়ার টুর্নামেন্ট — আপনার UID দিয়ে রেজিস্ট্রেশন করুন!',
    rtpNote: 'রুম আইডি ও পাসওয়ার্ড অ্যাডমিন থেকে',
    isFreeFireHub: true,
  },
  {
    id: 'game-trx-wingo',
    titleBn: 'TRX WinGo',
    titleEn: 'TRX WinGo',
    provider: 'Kotipoti Lottery',
    category: 'lottery',
    badge: '30s/1m',
    image: KOTIPOTI_ASSETS.trxWingoArt,
    accentFrom: '#16A34A',
    accentTo: '#064E3B',
    iconKey: 'ticket',
    descriptionBn: 'ব্লক-স্টাইল হ্যাশ লটারি — Green/Red/Purple, 0–9 নম্বর এবং Big/Small!',
    rtpNote: 'CSPRNG হ্যাশ লটারি',
    gameId: 'trx-wingo',
  },
  {
    id: 'game-moto-racing',
    titleBn: 'মোটো রেসিং লটারি',
    titleEn: 'Moto Racing',
    provider: 'Kotipoti Lottery',
    category: 'lottery',
    badge: 'হট ড্র',
    image: KOTIPOTI_ASSETS.motoRacingArt,
    accentFrom: '#15803D',
    accentTo: '#052E16',
    iconKey: 'flame',
    descriptionBn: 'রিয়েল-টাইম বাইক রেস নম্বর লটারি — ১–১০ বাইকের মধ্যে বিজয়ী বাছুন!',
    rtpNote: 'CSPRNG রেস লটারি',
    gameId: 'moto-racing',
  },
  {
    id: 'game-video-wingo',
    titleBn: 'ভিডিও WinGo',
    titleEn: 'Video WinGo',
    provider: 'Kotipoti Lottery',
    category: 'lottery',
    badge: 'লাইভ ড্র',
    image: KOTIPOTI_ASSETS.videoWingoArt,
    accentFrom: '#047857',
    accentTo: '#064E3B',
    iconKey: 'ticket',
    descriptionBn: 'অ্যানিমেটেড বল মেশিনে ঘুরে ঘুরে বের হওয়া ০–৯ বল নিয়ে WinGo ড্র!',
    rtpNote: 'CSPRNG বল মেশিন',
    gameId: 'video-wingo',
  },
  // ── Turn 10 Spotlight Games (VIP Aviator Blue, 7 Up Down, Dragon Tiger, Fishing, Poker, Bingo) ──
  {
    id: 'game-vip-aviator',
    titleBn: 'VIP Aviator (নীল)',
    titleEn: 'VIP Aviator Blue',
    provider: 'JILI VIP Crash',
    category: 'crash',
    badge: 'VIP নীল',
    accentFrom: '#1D4ED8',
    accentTo: '#091538',
    iconKey: 'plane',
    descriptionBn: 'নতুন রয়্যাল ব্লু লুকে VIP Aviator — অটো রাউন্ড, ডুয়াল প্যানেল ও সুপারসনিক ব্লু জেট।',
    rtpNote: 'ফ্রি-টু-প্লে CSPRNG ক্রাশ',
    gameId: 'vip-aviator',
  },
  {
    id: 'game-seven-up-down',
    titleBn: '7 Up Down',
    titleEn: '7 Up Down',
    provider: 'Royal Dice Table',
    category: 'live',
    badge: '5x জ্যাকপট',
    accentFrom: '#047857',
    accentTo: '#0F172A',
    iconKey: 'dice',
    descriptionBn: '২টি ডাইসের যোগফল ৭-এর নিচে (Down 2×), ঠিক ৭ (5×) নাকি উপরে (Up 2×)?',
    rtpNote: 'CSPRNG ডাইস টেবিল',
    gameId: 'seven-up-down',
  },
  {
    id: 'game-happy-fishing',
    titleBn: 'হ্যাপি ফিশিং',
    titleEn: 'Happy Fishing',
    provider: 'JILI Fishing',
    category: 'fishing',
    badge: 'হট ফিশ',
    accentFrom: '#0284C7',
    accentTo: '#0B2545',
    iconKey: 'fish',
    descriptionBn: 'ট্যাপ করে কামান দাগুন! সোনালি মাছ, হাঙর ও অক্টোপাস শিকার করে পয়েন্ট জিতুন।',
    rtpNote: 'লাইভ ক্যানভাস ফিশিং',
    gameId: 'happy-fishing',
  },
  {
    id: 'game-mega-fishing',
    titleBn: 'মেগা ফিশিং',
    titleEn: 'Mega Fishing',
    provider: 'JILI Fishing',
    category: 'fishing',
    badge: 'বস অক্টোপাস',
    accentFrom: '#0E7490',
    accentTo: '#0B1A33',
    iconKey: 'fish',
    descriptionBn: 'মেগা অক্টোপাস বস ও ক্রাউন শার্ক শুটিং — প্রতিটি শটে রিয়েল বুলেট ও কয়েন বার্স্ট।',
    rtpNote: 'লাইভ ক্যানভাস ফিশিং',
    gameId: 'mega-fishing',
  },
  {
    id: 'game-ocean-king',
    titleBn: 'ওশান কিং জ্যাকপট',
    titleEn: 'Ocean King',
    provider: 'FC Fishing',
    category: 'fishing',
    badge: '30x বস',
    accentFrom: '#1E3A8A',
    accentTo: '#0A192F',
    iconKey: 'fish',
    descriptionBn: 'গভীর সমুদ্রের রাজা ও গোল্ডেন ড্রাগন ফিশ শিকার করুন।',
    rtpNote: 'লাইভ ক্যানভাস ফিশিং',
    gameId: 'ocean-king',
  },
  {
    id: 'game-wild-bounty',
    titleBn: 'Wild Bounty Showdown',
    titleEn: 'Wild Bounty Showdown',
    provider: 'PG Style Slot',
    category: 'slots',
    badge: '×1024 হট',
    image: KOTIPOTI_ASSETS.wildBountyPoster,
    accentFrom: '#92400E',
    accentTo: '#1C1917',
    iconKey: 'crown',
    descriptionBn: '৩৬০০ WAYS ক্যাসকেডিং স্লট — ম্যাচ হলে প্রতীক পড়ে, গোল্ড ফ্রেম WILD হয় এবং গুণ ×1 থেকে ×1024 পর্যন্ত বাড়ে! Feature Buy ও Free Spins সহ।',
    rtpNote: 'PG স্টাইল CSPRNG · 3600 Ways',
    gameId: 'wild-bounty',
  },
  {
    id: 'game-bombing-fishing',
    titleBn: 'বোম্বিং ফিশিং',
    titleEn: 'Bombing Fishing',
    provider: 'JILI Fishing',
    category: 'fishing',
    badge: '35x বোম',
    accentFrom: '#B91C1C',
    accentTo: '#0F172A',
    iconKey: 'fish',
    descriptionBn: 'বম্ব ক্র্যাব ও টর্পেডো মাইন বস শিকার করে ৩৫× পর্যন্ত পয়েন্ট জিতুন।',
    rtpNote: 'লাইভ ক্যানভাস ফিশিং',
    gameId: 'bombing-fishing',
  },
  {
    id: 'game-golden-mermaid',
    titleBn: 'গোল্ডেন মারমেইড',
    titleEn: 'Golden Mermaid',
    provider: 'FC Fishing',
    category: 'fishing',
    badge: '40x কুইন',
    accentFrom: '#0F766E',
    accentTo: '#042F2E',
    iconKey: 'fish',
    descriptionBn: 'সোনালি মৎস্যকন্যা ও মুক্তা শেল শুট করে ৪০× পর্যন্ত জ্যাকপট!',
    rtpNote: 'লাইভ ক্যানভাস ফিশিং',
    gameId: 'golden-mermaid',
  },
  {
    id: 'game-dragon-reef',
    titleBn: 'ড্রাগন রিফ শুটার',
    titleEn: 'Dragon Reef',
    provider: 'BNG Fishing',
    category: 'fishing',
    badge: '50x বস',
    accentFrom: '#047857',
    accentTo: '#022C22',
    iconKey: 'fish',
    descriptionBn: 'কোরাল রিফ ড্রাগন বসের বিরুদ্ধে হাই-রিওয়ার্ড ফিশিং ব্যাটল।',
    rtpNote: 'লাইভ ক্যানভাস ফিশিং',
    gameId: 'dragon-reef',
  },
  {
    id: 'game-royal-shark',
    titleBn: 'রয়্যাল শার্ক হান্ট',
    titleEn: 'Royal Shark Hunt',
    provider: 'JILI Fishing',
    category: 'fishing',
    badge: '45x মেগা',
    accentFrom: '#9F1239',
    accentTo: '#090B16',
    iconKey: 'fish',
    descriptionBn: 'হাই-স্পিড ক্রিমসন ও মেগালোডন শার্ক শিকার করুন।',
    rtpNote: 'লাইভ ক্যানভাস ফিশিং',
    gameId: 'royal-shark',
  },
  {
    id: 'game-texas-poker',
    titleBn: 'রয়্যাল ভিডিও পোকার',
    titleEn: 'Royal Video Poker',
    provider: 'Poker Studio',
    category: 'poker',
    badge: '250x ফ্লাশ',
    accentFrom: '#065F46',
    accentTo: '#0B1F19',
    iconKey: 'crown',
    descriptionBn: '৫-কার্ড ড্র পোকার — পছন্দমতো কার্ড হোল্ড করুন, রয়্যাল ফ্লাশে 250× পর্যন্ত!',
    rtpNote: 'CSPRNG ৫২-কার্ড ডেক',
    gameId: 'texas-poker',
  },
  {
    id: 'game-bingo-lottery',
    titleBn: 'স্পিড বিঙ্গো লটারি',
    titleEn: 'Speed Bingo',
    provider: 'Kotipoti Lottery',
    category: 'lottery',
    badge: '20x ম্যাক্স',
    accentFrom: '#B45309',
    accentTo: '#1F123B',
    iconKey: 'ticket',
    descriptionBn: '৯ ঘরের বিঙ্গো কার্ডে ১০টি ড্র বল মিলিয়ে ২০× পর্যন্ত পয়েন্ট জিতুন।',
    rtpNote: 'CSPRNG বল মেশিন',
    gameId: 'bingo-lottery',
  },
  // ── Featured Attached-Artwork Slots & Crash ──
  {
    id: 'game-caishen',
    titleBn: 'কাইশেন ফরচুন',
    titleEn: 'Caishen Fortune',
    provider: 'JILI Style Slot',
    category: 'slots',
    badge: 'নতুন',
    image: KOTIPOTI_ASSETS.jiliCaishen,
    accentFrom: '#7C2D12',
    accentTo: '#1E1128',
    iconKey: 'coins',
    descriptionBn: '৩×৩ গোল্ডেন কাইশেন স্লট সিমুলেটর — লাকি লণ্ঠন ও কয়েন মিলিয়ে 12x পর্যন্ত জয়।',
    rtpNote: 'ভার্চুয়াল পয়েন্টস · CSPRNG',
    gameId: 'caishen-fortune',
  },
  {
    id: 'game-garuda',
    titleBn: 'ফরচুন গরুড় ৫০০',
    titleEn: 'Fortune Garuda 500',
    provider: 'JILI Style Slot',
    category: 'slots',
    badge: 'হট',
    image: KOTIPOTI_ASSETS.fortuneGaruda,
    accentFrom: '#78350F',
    accentTo: '#1F1633',
    iconKey: 'crown',
    descriptionBn: 'রয়্যাল গরুড় গোল্ডেন স্লট — ৩×৩ রিল ও স্ট্যাগার্ড স্পিন ইফেক্ট।',
    rtpNote: 'ভার্চুয়াল পয়েন্টস · CSPRNG',
    gameId: 'fortune-garuda',
  },
  {
    id: 'game-money-coming',
    titleBn: 'মানি কামিং ৩০কে',
    titleEn: 'Money Coming 30K',
    provider: 'JILI Style Slot',
    category: 'slots',
    badge: 'জ্যাকপট',
    image: KOTIPOTI_ASSETS.moneyComing,
    accentFrom: '#7F1D1D',
    accentTo: '#24142E',
    iconKey: 'sparkles',
    descriptionBn: 'হাই-এনার্জি হুইল ও স্লট সিমুলেটর — প্রতিটি স্পিন CSPRNG দ্বারা নির্ধারিত।',
    rtpNote: 'ভার্চুয়াল পয়েন্টস · CSPRNG',
    gameId: 'money-coming',
  },
  {
    id: 'game-crash',
    titleBn: 'স্কাই ক্রাশ (Aviator)',
    titleEn: 'Sky Crash',
    provider: 'Auto-Loop Crash',
    category: 'crash',
    badge: 'অটো রাউন্ড',
    image: KOTIPOTI_ASSETS.aviatorCard,
    accentFrom: '#5C0B22',
    accentTo: '#11121A',
    iconKey: 'plane',
    descriptionBn: 'ডুয়াল প্যানেল ও অটো ক্যাশ-আউটসহ অ্যাভিয়েটর-স্টাইল ক্রাশ গেম।',
    rtpNote: 'ফ্রি-টু-প্লে CSPRNG ক্রাশ',
    gameId: 'crash',
  },
  {
    id: 'game-super-elements',
    titleBn: 'সুপার এলিমেন্টস',
    titleEn: 'Super Elements',
    provider: 'Kotipoti Slot',
    category: 'slots',
    badge: '3x3 স্লট',
    image: KOTIPOTI_ASSETS.superElements,
    accentFrom: '#2F230C',
    accentTo: '#6B4810',
    iconKey: 'flame',
    descriptionBn: 'অ্যানিমেটেড ৩×৩ রিল স্লট সিমুলেটর।',
    rtpNote: 'ফ্রি-টু-প্লে CSPRNG রিল',
    gameId: 'super-elements',
  },
  {
    id: 'game-queen-inca',
    titleBn: 'কুইন অফ ইনকা ২',
    titleEn: 'Queen of Inca 2',
    provider: 'Kotipoti Slot',
    category: 'slots',
    badge: 'জনপ্রিয়',
    image: KOTIPOTI_ASSETS.queenInca,
    accentFrom: '#3E1C59',
    accentTo: '#1C1436',
    iconKey: 'crown',
    descriptionBn: 'রয়্যাল থিমড ৩×৩ স্লট সিমুলেটর।',
    rtpNote: 'ভার্চুয়াল পয়েন্টস · ফ্রি-টু-প্লে',
    gameId: 'queen-inca',
  },
  {
    id: 'game-mahjong',
    titleBn: 'মাহজং ওয়েজ PG',
    titleEn: 'Mahjong Ways',
    provider: 'PG Soft Style',
    category: 'slots',
    badge: 'PG স্টাইল',
    image: KOTIPOTI_ASSETS.pgSoft,
    accentFrom: '#1E293B',
    accentTo: '#0F172A',
    iconKey: 'dice',
    descriptionBn: 'ক্লাসিক মাহজং থিমের রিল স্লট সিমুলেটর।',
    rtpNote: 'CSPRNG ৩×৩ স্লট',
    gameId: 'mahjong-ways',
  },
  {
    id: 'game-bng-egypt',
    titleBn: 'সান অফ ইজিপ্ট BNG',
    titleEn: 'Sun of Egypt',
    provider: 'BNG Style',
    category: 'slots',
    badge: 'BNG স্টাইল',
    image: KOTIPOTI_ASSETS.bngLogo,
    accentFrom: '#065F46',
    accentTo: '#0F172A',
    iconKey: 'coins',
    descriptionBn: 'পিরামিড গোল্ড থিমড ৩×৩ স্লট গেম।',
    rtpNote: 'CSPRNG ৩×৩ স্লট',
    gameId: 'bng-sun-egypt',
  },
  {
    id: 'game-golden-dragon',
    titleBn: 'গোল্ডেন ড্রাগন',
    titleEn: 'Golden Dragon',
    provider: 'Kotipoti Slot',
    category: 'slots',
    badge: 'নতুন',
    accentFrom: '#991B1B',
    accentTo: '#451A03',
    iconKey: 'flame',
    descriptionBn: 'ড্রাগন ফায়ার স্লট সিমুলেটর — ৩টি একই প্রতীকে বড় মাল্টিপ্লায়ার।',
    rtpNote: 'CSPRNG স্লট',
    gameId: 'golden-dragon',
  },
  {
    id: 'game-olympus',
    titleBn: 'অলিম্পাস থান্ডার',
    titleEn: 'Olympus Thunder',
    provider: 'Kotipoti Slot',
    category: 'slots',
    badge: 'বজ্র স্লট',
    accentFrom: '#312E81',
    accentTo: '#0F172A',
    iconKey: 'sparkles',
    descriptionBn: 'বিদ্যুৎ-ঝলক থিমের দ্রুত গতির স্লট।',
    rtpNote: 'CSPRNG স্লট',
    gameId: 'olympus-thunder',
  },

  // ── 4 Mines / Treasure Vault Games ──
  {
    id: 'game-mines-classic',
    titleBn: 'ডায়মন্ড মাইনস',
    titleEn: 'Diamond Mines',
    provider: 'Arcade 5x5',
    category: 'arcade',
    badge: 'জনপ্রিয়',
    accentFrom: '#0E7490',
    accentTo: '#0F172A',
    iconKey: 'sparkles',
    descriptionBn: '৫×৫ গ্রিডে মাইন এড়িয়ে হীরা খুঁজুন — যেকোনো সময় ক্যাশ আউট করুন!',
    rtpNote: 'CSPRNG মাইনস ইঞ্জিন',
    gameId: 'mines-classic',
  },
  {
    id: 'game-gold-vault',
    titleBn: 'গোল্ড ভল্ট ব্রেকার',
    titleEn: 'Gold Vault',
    provider: 'Arcade 5x5',
    category: 'arcade',
    badge: 'নতুন',
    accentFrom: '#B45309',
    accentTo: '#1C1917',
    iconKey: 'coins',
    descriptionBn: 'সুরক্ষিত ভল্ট খুলে সোনা সংগ্রহ করুন এবং মাল্টিপ্লায়ার বাড়ান।',
    rtpNote: 'CSPRNG ভল্ট গেম',
    gameId: 'gold-vault',
  },
  {
    id: 'game-gem-hunter',
    titleBn: 'জেম হান্টার',
    titleEn: 'Gem Hunter',
    provider: 'Arcade 5x5',
    category: 'arcade',
    badge: 'মাইনস',
    accentFrom: '#6D28D9',
    accentTo: '#1E1B4B',
    iconKey: 'crown',
    descriptionBn: 'রত্নভর্তি গুহায় নিরাপদ টাইল বেছে নিন।',
    rtpNote: 'CSPRNG মাইনস',
    gameId: 'gem-hunter',
  },
  {
    id: 'game-pirate-chest',
    titleBn: 'পাইরেট চেস্ট',
    titleEn: 'Pirate Chest',
    provider: 'Arcade 5x5',
    category: 'arcade',
    badge: 'ট্রেজার',
    accentFrom: '#166534',
    accentTo: '#0C1F17',
    iconKey: 'trophy',
    descriptionBn: 'জলদস্যুর গুপ্তধন সিন্দুক খুলুন ও ফাঁদ এড়িয়ে চলুন।',
    rtpNote: 'CSPRNG ট্রেজার',
    gameId: 'pirate-chest',
  },

  // ── 3 Plinko Drop Games ──
  {
    id: 'game-plinko-gold',
    titleBn: 'গোল্ডেন প্লিঙ্কো',
    titleEn: 'Golden Plinko',
    provider: 'Pegboard Drop',
    category: 'arcade',
    badge: '29x ম্যাক্স',
    accentFrom: '#A16207',
    accentTo: '#1E1B4B',
    iconKey: 'coins',
    descriptionBn: 'বল ফেলে দিন ৮ সারির পেগবোর্ডে — রিস্ক বেছে নিন Low/Medium/High।',
    rtpNote: 'CSPRNG প্লিঙ্কো',
    gameId: 'plinko-gold',
  },
  {
    id: 'game-neon-drop',
    titleBn: 'নিয়ন বল ড্রপ',
    titleEn: 'Neon Drop',
    provider: 'Pegboard Drop',
    category: 'arcade',
    badge: 'নতুন',
    accentFrom: '#0369A1',
    accentTo: '#2E1065',
    iconKey: 'sparkles',
    descriptionBn: 'রঙিন নিয়ন পেগবোর্ড দিয়ে বল ফেলে মাল্টিপ্লায়ার ধরুন।',
    rtpNote: 'CSPRNG প্লিঙ্কো',
    gameId: 'neon-drop',
  },
  {
    id: 'game-ruby-cascade',
    titleBn: 'রুবি ক্যাসকেড',
    titleEn: 'Ruby Cascade',
    provider: 'Pegboard Drop',
    category: 'arcade',
    badge: 'হাই রিস্ক',
    accentFrom: '#9F1239',
    accentTo: '#18181B',
    iconKey: 'flame',
    descriptionBn: 'লাল রুবি প্লিঙ্কো বোর্ডে দ্রুত বল ড্রপ গেম।',
    rtpNote: 'CSPRNG প্লিঙ্কো',
    gameId: 'ruby-cascade',
  },

  // ── 4 Instant Flip & Card Table Games ──
  {
    id: 'game-heads-tails',
    titleBn: 'গোল্ডেন কয়েন ফ্লিপ',
    titleEn: 'Coin Flip',
    provider: 'Instant Game',
    category: 'arcade',
    badge: '1.96x',
    accentFrom: '#CA8A04',
    accentTo: '#1F2937',
    iconKey: 'coins',
    descriptionBn: 'হেড নাকি টেল? এক ট্যাপেই অ্যানিমেটেড কয়েন ফ্লিপ।',
    rtpNote: 'CSPRNG 50/50 ফ্লিপ',
    gameId: 'heads-tails',
  },
  {
    id: 'game-hi-lo',
    titleBn: 'রয়্যাল হাই-লো কার্ড',
    titleEn: 'Hi-Lo Card',
    provider: 'Card Game',
    category: 'live',
    badge: 'কার্ড',
    accentFrom: '#1D4ED8',
    accentTo: '#0F172A',
    iconKey: 'dice',
    descriptionBn: 'পরবর্তী কার্ডটি বড় (High) নাকি ছোট (Low) হবে অনুমান করুন।',
    rtpNote: 'CSPRNG কার্ড ইঞ্জিন',
    gameId: 'hi-lo-royal',
  },
  {
    id: 'game-dragon-tiger',
    titleBn: 'ড্রাগন বনাম টাইগার',
    titleEn: 'Dragon vs Tiger',
    provider: 'Live Table Sim',
    category: 'live',
    badge: 'হট',
    accentFrom: '#B91C1C',
    accentTo: '#1E1B4B',
    iconKey: 'swords',
    descriptionBn: 'ড্রাগন, টাইগার নাকি টাই — এক কার্ডে দ্রুত ফলাফল।',
    rtpNote: 'CSPRNG কার্ড টেবিল',
    gameId: 'dragon-tiger',
  },
  {
    id: 'game-andar-bahar',
    titleBn: 'আন্দার বাহার',
    titleEn: 'Andar Bahar',
    provider: 'Classic Card',
    category: 'live',
    badge: 'ক্লাসিক',
    accentFrom: '#0F766E',
    accentTo: '#1E1B4B',
    iconKey: 'ticket',
    descriptionBn: 'জোকার কার্ডটি আন্দারে পড়বে নাকি বাহরে — অনুমান করে খেলুন।',
    rtpNote: 'CSPRNG কার্ড ড্র',
    gameId: 'andar-bahar',
  },

  // ── 4 Dice / Limbo / Tower / Penalty Games ──
  {
    id: 'game-lucky-dice',
    titleBn: 'লাকি ডাইস স্লাইডার',
    titleEn: 'Lucky Dice',
    provider: 'Turbo Dice',
    category: 'crash',
    badge: 'কাস্টম অডস',
    accentFrom: '#0284C7',
    accentTo: '#0F172A',
    iconKey: 'dice',
    descriptionBn: 'স্লাইডার দিয়ে টার্গেট সেট করুন — Under বা Over রোল করুন।',
    rtpNote: 'CSPRNG ডাইস',
    gameId: 'lucky-dice',
  },
  {
    id: 'game-limbo',
    titleBn: 'লিম্বো রকেট',
    titleEn: 'Limbo Rocket',
    provider: 'Crash Turbo',
    category: 'crash',
    badge: '100x ম্যাক্স',
    accentFrom: '#7E22CE',
    accentTo: '#0F172A',
    iconKey: 'plane',
    descriptionBn: 'নিজের টার্গেট মাল্টিপ্লায়ার লিখে রকেট লঞ্চ করুন!',
    rtpNote: 'CSPRNG লিম্বো',
    gameId: 'limbo-rocket',
  },
  {
    id: 'game-tower',
    titleBn: 'রয়্যাল টাওয়ার',
    titleEn: 'Royal Tower',
    provider: 'Level Climb',
    category: 'arcade',
    badge: '৬ লেভেল',
    accentFrom: '#4338CA',
    accentTo: '#0F172A',
    iconKey: 'crown',
    descriptionBn: 'প্রতিটি ফ্লোরে নিরাপদ দরজা খুঁজে উপরে উঠুন এবং ক্যাশ আউট করুন।',
    rtpNote: 'CSPRNG টাওয়ার',
    gameId: 'royal-tower',
  },
  {
    id: 'game-penalty',
    titleBn: 'পেনাল্টি শুটআউট',
    titleEn: 'Penalty Kick',
    provider: 'Sports Arcade',
    category: 'sports',
    badge: 'গোল গেম',
    accentFrom: '#15803D',
    accentTo: '#0F172A',
    iconKey: 'trophy',
    descriptionBn: 'বাম, মাঝখান বা ডান দিকে শট নিয়ে গোলকিপারকে হারান!',
    rtpNote: 'CSPRNG শুটআউট',
    gameId: 'penalty-kick',
  },

  // ── 4 Scratch / Roulette / Keno / Color Blast Games ──
  {
    id: 'game-scratch',
    titleBn: 'লাকি স্ক্র্যাচ কার্ড',
    titleEn: 'Lucky Scratch',
    provider: 'Instant Win',
    category: 'lottery',
    badge: '10x ম্যাক্স',
    accentFrom: '#DB2777',
    accentTo: '#1E1B4B',
    iconKey: 'ticket',
    descriptionBn: '৯টি ঘর ঘষে ৩/৪/৫টি একই প্রতীক মিলিয়ে জিতে নিন।',
    rtpNote: 'CSPRNG স্ক্র্যাচ',
    gameId: 'lucky-scratch',
  },
  {
    id: 'game-roulette',
    titleBn: 'মেগা রুলেট',
    titleEn: 'Mega Roulette',
    provider: 'European Wheel',
    category: 'live',
    badge: '36x পর্যন্ত',
    accentFrom: '#991B1B',
    accentTo: '#064E3B',
    iconKey: 'sparkles',
    descriptionBn: 'লাল, কালো, সবুজ (0), জোড় বা বিজোড় নির্বাচন করুন।',
    rtpNote: 'CSPRNG রুলেট',
    gameId: 'mega-roulette',
  },
  {
    id: 'game-keno',
    titleBn: 'কেনো লাকি নম্বর',
    titleEn: 'Keno Numbers',
    provider: 'Number Draw',
    category: 'lottery',
    badge: '35x ম্যাক্স',
    accentFrom: '#0F766E',
    accentTo: '#172554',
    iconKey: 'coins',
    descriptionBn: '১–২০ থেকে ৫টি লাকি নম্বর বাছুন — ৬টি ড্রয়ে মিললেই পয়েন্ট!',
    rtpNote: 'CSPRNG কেনো',
    gameId: 'number-keno',
  },
  {
    id: 'game-color-blast',
    titleBn: 'কালার ব্লাস্ট',
    titleEn: 'Color Blast',
    provider: 'Turbo Color',
    category: 'lottery',
    badge: '5.5x',
    accentFrom: '#BE185D',
    accentTo: '#312E81',
    iconKey: 'sparkles',
    descriptionBn: '৬টি রঙের মধ্যে আপনার লাকি কালার নির্বাচন করুন।',
    rtpNote: 'CSPRNG কালার ড্র',
    gameId: 'color-blast',
  },

  // ── Existing Core Games & Live Hubs ──
  {
    id: 'game-wingo',
    titleBn: 'WinGo লটারি',
    titleEn: 'WinGo Lottery',
    provider: 'Kotipoti Lottery',
    category: 'lottery',
    badge: 'লাইভ ড্র',
    image: KOTIPOTI_ASSETS.wingoArt,
    accentFrom: '#16A34A',
    accentTo: '#064E3B',
    iconKey: 'ticket',
    descriptionBn: 'Green / Purple / Red, 0-9 এবং Big / Small ফ্রি-টু-প্লে ড্র গেম।',
    rtpNote: 'ভার্চুয়াল পয়েন্টস · কোনো আসল টাকা নয়',
    gameId: 'wingo',
  },
  {
    id: 'game-crazy-wheel',
    titleBn: 'Crazy Time (ক্রেজি হুইল)',
    titleEn: 'Crazy Time Wheel',
    provider: 'Live Wheel Sim',
    category: 'live',
    badge: 'অরিজিনাল চাকা',
    image: KOTIPOTI_ASSETS.crazyTimeWheel,
    accentFrom: '#4A1845',
    accentTo: '#17153B',
    iconKey: 'sparkles',
    descriptionBn: '৫৪ ঘরের অরিজিনাল ক্রেজি টাইম চাকা — 1, 2, 5, 10 ও Coin Flip / Cash Hunt / Pachinko / Crazy Time!',
    rtpNote: 'CSPRNG ৫৪-সেগমেন্ট চাকা',
    gameId: 'crazy-wheel',
  },
  {
    id: 'game-player-banker',
    titleBn: 'প্লেয়ার বনাম ব্যাংকার',
    titleEn: 'Player vs Banker',
    provider: 'Card Table Sim',
    category: 'live',
    badge: 'কার্ড গেম',
    image: KOTIPOTI_ASSETS.playerBanker,
    accentFrom: '#0E3B2B',
    accentTo: '#191433',
    iconKey: 'dice',
    descriptionBn: 'প্লেয়ার, ব্যাংকার বা টাই নির্বাচন করে ২-কার্ড ড্র খেলুন।',
    rtpNote: 'ফ্রি-টু-প্লে কার্ড টেবিল',
    gameId: 'player-banker',
  },
  {
    id: 'game-5d',
    titleBn: '5D লটারি',
    titleEn: '5D Lotre',
    provider: 'Kotipoti Lottery',
    category: 'lottery',
    badge: '5 ডিজিট',
    accentFrom: '#16A34A',
    accentTo: '#064E3B',
    iconKey: 'coins',
    descriptionBn: 'A/B/C/D/E প্রতিটি পজিশন ও ৫ সংখ্যার যোগফল Big/Small বা Odd/Even অনুমান করুন।',
    rtpNote: 'স্বচ্ছ CSPRNG ড্র',
    gameId: 'd5',
  },
  {
    id: 'game-k3',
    titleBn: 'K3 ডাইস লটারি',
    titleEn: 'K3 Dice',
    provider: 'Kotipoti Lottery',
    category: 'lottery',
    badge: '3 ডাইস',
    image: KOTIPOTI_ASSETS.k3Art,
    accentFrom: '#16A34A',
    accentTo: '#064E3B',
    iconKey: 'dice',
    descriptionBn: '৩টি ডাইসের যোগফল Big, Small, Odd, Even, ২-সেম বা ট্রিপল।',
    rtpNote: 'স্বচ্ছ CSPRNG ডাইস',
    gameId: 'k3',
  },
  {
    id: 'mod-live-cricket',
    titleBn: 'ক্রিকেট লাইভ হাব',
    titleEn: 'Live Cricket Hub',
    provider: 'Open Sports API',
    category: 'sports',
    badge: 'ওভার/বল',
    image: KOTIPOTI_ASSETS.cricketHero,
    accentFrom: '#0F3D2E',
    accentTo: '#10213A',
    iconKey: 'trophy',
    descriptionBn: 'লাইভ ক্রিকেট স্কোরকার্ড, ওভার/বল মার্কেট ও ভার্চুয়াল ম্যাচ প্রেডিক্টর।',
    rtpNote: 'Open API + Fallback · Free-to-Play',
    isSportsHub: true,
  },
  {
    id: 'mod-live-football',
    titleBn: 'ফুটবল ম্যাচ সেন্টার',
    titleEn: 'Football Center',
    provider: 'TheSportsDB Adapter',
    category: 'sports',
    badge: 'ওপেন API',
    image: KOTIPOTI_ASSETS.footballHero,
    accentFrom: '#172A57',
    accentTo: '#121026',
    iconKey: 'flame',
    descriptionBn: 'ফুটবল লাইভ ম্যাচ, স্ট্যান্ডিংস ও ফ্রি-টু-প্লে প্রেডিক্টর।',
    rtpNote: 'Open API + Local Fallback',
    isSportsHub: true,
  },
  {
    id: 'mod-open-draw',
    titleBn: '৬/৪৯ ওপেন ড্র স্টুডিও',
    titleEn: '6/49 Open Draw',
    provider: 'SHA-256 Studio',
    category: 'lottery',
    badge: 'SHA-256',
    accentFrom: '#3A280F',
    accentTo: '#1B1738',
    iconKey: 'ticket',
    descriptionBn: 'ক্রিপ্টোগ্রাফিক SHA-256 ভেরিফিকেশনসহ ইভেন্ট র‍্যাফেল ও নম্বর ড্র।',
    rtpNote: 'শিক্ষামূলক ও ইভেন্ট ডেমো',
    isDrawStudio: true,
  },
  {
    id: 'mod-free-games',
    titleBn: 'ফ্রি PC গেমস (API)',
    titleEn: 'Free PC Games',
    provider: 'FreeToGame API',
    category: 'hot',
    badge: 'ওপেন API',
    accentFrom: '#0F4C5C',
    accentTo: '#151A3B',
    iconKey: 'swords',
    descriptionBn: 'FreeToGame পাবলিক API থেকে সরাসরি লোড করা রিয়েল ফ্রি-টু-প্লে পিসি গেমসের তালিকা।',
    rtpNote: 'লাইভ ওপেন API ক্যাটালগ',
    isFreeGamesCatalog: true,
  },
];

export const WALLET_METHODS: WalletMethod[] = [
  { id: 'bkash', name: 'bKash', shortLabel: 'bKash', accent: '#E2136E', badgeImg: KOTIPOTI_ASSETS.bkashBadge },
  { id: 'nagad', name: 'Nagad', shortLabel: 'নগদ', accent: '#F25430', badgeImg: KOTIPOTI_ASSETS.nagadBadge },
  { id: 'rocket', name: 'Rocket', shortLabel: 'Rocket', accent: '#8C3494', badgeImg: KOTIPOTI_ASSETS.rocketBadge },
  { id: 'upay', name: 'Upay', shortLabel: 'Upay', accent: '#0066B3', badgeImg: KOTIPOTI_ASSETS.upayBadge },
];

export const PRESET_AMOUNTS = [100, 200, 300, 500, 1000, 2000, 3000, 5000];

export const DEFAULT_APP_SETTINGS = {
  appTitle: 'কোটিপতি',
  announcement: 'কোনো রিয়েল মানি লেনদেন নয় — সব গেম ফ্রি-টু-প্লে।',
  bkashNumber: '01700-000000',
  nagadNumber: '01800-000000',
  rocketNumber: '01900-000000',
  upayNumber: '01600-000000',
  bkashNumbersPool: '',
  nagadNumbersPool: '',
  rocketNumbersPool: '',
  upayNumbersPool: '',
  bkashType: 'personal' as 'personal' | 'payment' | 'agent',
  nagadType: 'personal' as 'personal' | 'payment' | 'agent',
  rocketType: 'personal' as 'personal' | 'payment' | 'agent',
  upayType: 'personal' as 'personal' | 'payment' | 'agent',
  minDeposit: 100,
  maxDeposit: 50000,
  minWithdraw: 300,
  referralBonus: 50,
  firstDepositBonusPercent: 68,
  turnoverMultiplier: 10,
  disabledGames: [] as string[],
  globalWinRate: 50,
  crashMaxMultiplier: 1000,
  gameWinRatesJson: '{}',
};

export const DRAWER_LINKS: { id: string; labelBn: string; labelEn: string; route?: string; action?: string }[] = [
  { id: 'lottery', labelBn: 'WinGo ও লটারি গেম', labelEn: 'WinGo & Lottery', route: 'games' },
  { id: 'sports', labelBn: 'ক্রিকেট ও ফুটবল পিক', labelEn: 'Cricket & Football', route: 'sports-pick' },
  { id: 'free-fire', labelBn: 'ফ্রি ফায়ার টুর্নামেন্ট', labelEn: 'Free Fire Cup', route: 'free-fire' },
  { id: 'my-rewards', labelBn: 'আমার পুরস্কার (8/18/28)', labelEn: 'My Rewards', route: 'my-rewards' },
  { id: 'vip', labelBn: 'VIP লেভেল ও পুরস্কার', labelEn: 'VIP Level', route: 'vip' },
  { id: 'gift-code', labelBn: 'গিফট কোড রিডিম', labelEn: 'Gift Code', route: 'gift-code' },
  { id: 'free-games', labelBn: 'ফ্রি PC গেমস (API)', labelEn: 'Free PC Games API', route: 'free-games' },
  { id: 'opendraw', labelBn: 'ওপেন ড্র স্টুডিও', labelEn: 'Open Draw Studio', route: 'draw' },
  { id: 'favorites', labelBn: 'পছন্দ', labelEn: 'Favorites', action: 'favorites' },
  { id: 'recent', labelBn: 'সাম্প্রতিক', labelEn: 'Recent', action: 'recent' },
  { id: 'wallet', labelBn: 'জমা দিন (Deposit)', labelEn: 'Deposit', route: 'deposit' },
  { id: 'withdraw', labelBn: 'উত্তোলন করুন (Withdraw)', labelEn: 'Withdraw', route: 'withdraw' },
  { id: 'wallet-records', labelBn: 'জমা ও উত্তোলন রেকর্ড', labelEn: 'Wallet Records', route: 'wallet-records' },
  { id: 'security', labelBn: 'সুরক্ষা কেন্দ্র', labelEn: 'Security Center', action: 'security' },
  { id: 'rewards', labelBn: 'আমন্ত্রণ ও রেফারেল', labelEn: 'Invite & Referral', route: 'rewards' },
  { id: 'live-chat', labelBn: 'লাইভ চ্যাট সাপোর্ট', labelEn: 'Live Chat Support', action: 'live-chat' },
  { id: 'feedback', labelBn: 'অভিযোগ / পরামর্শ', labelEn: 'Feedback & Complaints', route: 'feedback' },
  { id: 'server', labelBn: 'API ও সার্ভার স্ট্যাটাস', labelEn: 'API Status', route: 'architecture' },
  { id: 'lang', labelBn: 'ভাষা (বাংলা/English)', labelEn: 'Language (EN/BN)', action: 'language' },
  { id: 'support', labelBn: 'গ্রাহক সেবা', labelEn: 'Support', action: 'support' },
  { id: 'faq', labelBn: 'FAQ', labelEn: 'FAQ', action: 'faq' },
  { id: 'logout', labelBn: 'লগ আউট', labelEn: 'Log Out', action: 'logout' },
];

export const ADMIN_EMAIL = 'itbdlimitedsupport@gmail.com';
