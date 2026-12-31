/**
 * Admin-configurable sports custom markets & 8/18/28 monthly reward day helpers.
 */

export interface AdminMarketOption {
  id: string;
  label: string;
  odds: number;
}

export interface AdminCustomMarket {
  id: string;
  title: string;
  locked?: boolean;
  winnerOptionId?: string;
  options: AdminMarketOption[];
}

export function parseCustomMarketsJson(raw: string | undefined): AdminCustomMarket[] {
  if (!raw || typeof raw !== 'string') return [];
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((m): m is AdminCustomMarket => Boolean(m && typeof m.title === 'string' && Array.isArray(m.options)))
      .slice(0, 16)
      .map((m, mi) => ({
        id: String(m.id || `mk_${mi}`),
        title: String(m.title).trim().slice(0, 80),
        locked: Boolean(m.locked),
        winnerOptionId: m.winnerOptionId ? String(m.winnerOptionId) : '',
        options: m.options
          .filter((o) => o && typeof o.label === 'string')
          .slice(0, 8)
          .map((o, oi) => ({
            id: String(o.id || `op_${mi}_${oi}`),
            label: String(o.label).trim().slice(0, 50),
            odds: Math.max(1.01, Math.min(50, Number(o.odds) || 1.85)),
          })),
      }));
  } catch {
    return [];
  }
}

export function stringifyCustomMarkets(markets: AdminCustomMarket[]): string {
  const clean = markets.slice(0, 16).map((m) => ({
    id: m.id,
    title: m.title.trim().slice(0, 80),
    locked: Boolean(m.locked),
    winnerOptionId: m.winnerOptionId ?? '',
    options: m.options.slice(0, 8).map((o) => ({
      id: o.id,
      label: o.label.trim().slice(0, 50),
      odds: Math.max(1.01, Math.min(50, Number(o.odds) || 1.85)),
    })),
  }));
  const json = JSON.stringify(clean);
  return json.length <= 12000 ? json : JSON.stringify(clean.slice(0, 6));
}

export function buildCricketPresetMarkets(homeTeam: string, awayTeam: string): AdminCustomMarket[] {
  const h = homeTeam.trim() || 'Team A';
  const a = awayTeam.trim() || 'Team B';
  return [
    {
      id: 'cr_toss',
      title: 'টস বিজয়ী (Toss Winner)',
      options: [
        { id: 'home', label: h, odds: 1.92 },
        { id: 'away', label: a, odds: 1.92 },
      ],
    },
    {
      id: 'cr_over_runs',
      title: 'পরবর্তী ওভারের রান (Over 6.5)',
      options: [
        { id: 'over', label: 'ওভার 6.5 রান', odds: 1.85 },
        { id: 'under', label: 'আন্ডার 6.5 রান', odds: 1.95 },
      ],
    },
    {
      id: 'cr_next_ball',
      title: 'পরবর্তী বল (Next Ball Outcome)',
      options: [
        { id: 'dot', label: 'ডট (0)', odds: 2.3 },
        { id: '1_3', label: '১–৩ রান', odds: 1.95 },
        { id: '4', label: 'চার (4)', odds: 4.5 },
        { id: '6', label: 'ছক্কা (6)', odds: 7.2 },
        { id: 'w', label: 'উইকেট', odds: 9.5 },
      ],
    },
    {
      id: 'cr_total_fours',
      title: 'মোট চার Odd / Even',
      options: [
        { id: 'odd', label: 'Odd (বিজোড়)', odds: 1.88 },
        { id: 'even', label: 'Even (জোড়)', odds: 1.88 },
      ],
    },
    {
      id: 'cr_total_sixes',
      title: 'মোট ছক্কা (Total Sixes 8.5)',
      options: [
        { id: 'over', label: 'ওভার 8.5', odds: 1.9 },
        { id: 'under', label: 'আন্ডার 8.5', odds: 1.9 },
      ],
    },
    {
      id: 'cr_top_score',
      title: '১ম ইনিংস মোট রান (165.5)',
      options: [
        { id: 'over', label: 'ওভার 165.5', odds: 1.87 },
        { id: 'under', label: 'আন্ডার 165.5', odds: 1.93 },
      ],
    },
  ];
}

export function buildFootballPresetMarkets(homeTeam: string, awayTeam: string): AdminCustomMarket[] {
  const h = homeTeam.trim() || 'Team A';
  const a = awayTeam.trim() || 'Team B';
  return [
    {
      id: 'fb_ou_25',
      title: 'মোট গোল (Over / Under 2.5)',
      options: [
        { id: 'over', label: 'ওভার 2.5 গোল', odds: 1.86 },
        { id: 'under', label: 'আন্ডার 2.5 গোল', odds: 1.94 },
      ],
    },
    {
      id: 'fb_btts',
      title: 'উভয় দল গোল করবে (BTTS)',
      options: [
        { id: 'yes', label: 'হ্যাঁ (Yes)', odds: 1.78 },
        { id: 'no', label: 'না (No)', odds: 2.02 },
      ],
    },
    {
      id: 'fb_first_goal',
      title: 'প্রথম গোল (First Team to Score)',
      options: [
        { id: 'home', label: h, odds: 1.9 },
        { id: 'none', label: 'কোনো গোল নয়', odds: 8.5 },
        { id: 'away', label: a, odds: 2.2 },
      ],
    },
    {
      id: 'fb_corners',
      title: 'মোট কর্নার (Corners 9.5)',
      options: [
        { id: 'over', label: 'ওভার 9.5', odds: 1.92 },
        { id: 'under', label: 'আন্ডার 9.5', odds: 1.88 },
      ],
    },
    {
      id: 'fb_ht',
      title: 'হাফ-টাইম রেজাল্ট (HT)',
      options: [
        { id: 'home', label: h, odds: 2.45 },
        { id: 'draw', label: 'ড্র', odds: 2.15 },
        { id: 'away', label: a, odds: 3.1 },
      ],
    },
  ];
}

export const REWARD_DAYS = [
  {
    day: 8 as const,
    amount: 88,
    labelBn: 'লাকি মিস্ট্রি বোনাস',
    shortBn: '8 তারিখ',
    descriptionBn: 'প্রতি মাসের ৮ তারিখে সকল সক্রিয় সদস্য এই বিশেষ লাকি মিস্ট্রি বোনাস এক ক্লিকে দাবি করতে পারবেন।',
  },
  {
    day: 18 as const,
    amount: 188,
    labelBn: 'রহস্যময় প্রিমিয়াম উপহার',
    shortBn: '18 তারিখ',
    descriptionBn: 'প্রতি মাসের ১৮ তারিখে এই প্রিমিয়াম উপহারটি সরাসরি আপনার ব্যালেন্সে যুক্ত করার জন্য উন্মুক্ত হবে।',
  },
  {
    day: 28 as const,
    amount: 288,
    labelBn: 'মেগা কোটিপতি বোনাস',
    shortBn: '28 তারিখ',
    descriptionBn: 'প্রতি মাসের ২৮ তারিখে মাস-শেষের মেগা বোনাস দাবি করতে পারবেন — প্রতিটি তারিখে একবার করে প্রযোজ্য।',
  },
] as const;

export interface RewardDayState {
  day: 8 | 18 | 28;
  rewardId: string;
  labelBn: string;
  shortBn: string;
  descriptionBn: string;
  amount: number;
  status: 'claimable' | 'claimed' | 'upcoming' | 'passed';
  daysLeft: number;
  targetDateIso: string;
  targetDateDisplay: string;
  msRemaining: number;
}

export interface RewardCountdownParts {
  days: number;
  hours: string;
  minutes: string;
  seconds: string;
  hhMmSs: string;
}

export function formatRewardCountdown(msRemaining: number): RewardCountdownParts {
  const safeMs = Math.max(0, Math.floor(msRemaining));
  const totalSeconds = Math.floor(safeMs / 1000);
  const days = Math.floor(totalSeconds / 86_400);
  const hoursNum = Math.floor((totalSeconds % 86_400) / 3600);
  const minutesNum = Math.floor((totalSeconds % 3600) / 60);
  const secondsNum = totalSeconds % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  const hours = pad(hoursNum);
  const minutes = pad(minutesNum);
  const seconds = pad(secondsNum);
  return {
    days,
    hours,
    minutes,
    seconds,
    hhMmSs: `${hours}:${minutes}:${seconds}`,
  };
}

export function getRewardDayStatuses(
  claimedRewardIds: readonly string[],
  now = new Date(),
): RewardDayState[] {
  const year = now.getFullYear();
  const monthIdx = now.getMonth();
  const month = monthIdx + 1;
  const today = now.getDate();
  const pad = (n: number) => String(n).padStart(2, '0');
  const claimedSet = new Set(claimedRewardIds);

  const states: RewardDayState[] = REWARD_DAYS.map((cfg) => {
    const currentRewardId = `reward_day_${year}_${pad(month)}_${pad(cfg.day)}`;
    const isCurrentMonthClaimed = claimedSet.has(currentRewardId);

    if (today === cfg.day) {
      const display = `${year}.${pad(month)}.${pad(cfg.day)}`;
      return {
        ...cfg,
        rewardId: currentRewardId,
        status: isCurrentMonthClaimed ? ('claimed' as const) : ('claimable' as const),
        daysLeft: 0,
        targetDateIso: `${year}-${pad(month)}-${pad(cfg.day)}`,
        targetDateDisplay: display,
        msRemaining: 0,
      };
    }

    if (today < cfg.day) {
      const targetDate = new Date(year, monthIdx, cfg.day, 0, 0, 0, 0);
      const msRemaining = Math.max(0, targetDate.getTime() - now.getTime());
      const display = `${year}.${pad(month)}.${pad(cfg.day)}`;
      return {
        ...cfg,
        rewardId: currentRewardId,
        status: isCurrentMonthClaimed ? ('claimed' as const) : ('upcoming' as const),
        daysLeft: cfg.day - today,
        targetDateIso: `${year}-${pad(month)}-${pad(cfg.day)}`,
        targetDateDisplay: display,
        msRemaining,
      };
    }

    // Passed for this month -> roll target forward cleanly to next month's date
    const nextDate = new Date(year, monthIdx + 1, cfg.day, 0, 0, 0, 0);
    const nextYear = nextDate.getFullYear();
    const nextMonth = nextDate.getMonth() + 1;
    const msRemaining = Math.max(0, nextDate.getTime() - now.getTime());
    const diffMs = nextDate.getTime() - new Date(year, monthIdx, today, 0, 0, 0, 0).getTime();
    const daysLeft = Math.max(1, Math.round(diffMs / 86_400_000));
    const display = `${nextYear}.${pad(nextMonth)}.${pad(cfg.day)}`;
    return {
      ...cfg,
      rewardId: currentRewardId,
      status: isCurrentMonthClaimed ? ('claimed' as const) : ('passed' as const),
      daysLeft,
      targetDateIso: `${nextYear}-${pad(nextMonth)}-${pad(cfg.day)}`,
      targetDateDisplay: display,
      msRemaining,
    };
  });

  // Sort claimable first, then soonest upcoming/passed date, then claimed
  const rank = (s: RewardDayState['status']) =>
    s === 'claimable' ? 0 : s === 'upcoming' ? 1 : s === 'passed' ? 2 : 3;
  return states.sort((a, b) => rank(a.status) - rank(b.status) || a.msRemaining - b.msRemaining);
}

export const ACTIVITY_REWARD_TIERS = [
  { minWager: 0, multiplier: 0.5, labelBn: 'স্টার্টার' },
  { minWager: 500, multiplier: 1.0, labelBn: 'অ্যাক্টিভ' },
  { minWager: 2000, multiplier: 1.75, labelBn: 'প্রো প্লেয়ার' },
  { minWager: 10000, multiplier: 2.5, labelBn: 'এলিট' },
  { minWager: 30000, multiplier: 4.0, labelBn: 'VIP মাস্টার' },
  { minWager: 100000, multiplier: 6.0, labelBn: 'লেজেন্ড' },
] as const;

export interface ScaledRewardResult {
  amount: number;
  multiplier: number;
  tierLabelBn: string;
  nextTierMin: number | null;
}

export function computeActivityScaledRewardAmount(
  baseAmount: number,
  monthlyWagered: number,
): ScaledRewardResult {
  const safeBase = Math.max(10, Number(baseAmount) || 88);
  const safeWager = Math.max(0, Number(monthlyWagered) || 0);
  let idx = 0;
  for (let i = 0; i < ACTIVITY_REWARD_TIERS.length; i += 1) {
    if (safeWager >= ACTIVITY_REWARD_TIERS[i].minWager) idx = i;
  }
  const tier = ACTIVITY_REWARD_TIERS[idx];
  const next = ACTIVITY_REWARD_TIERS[idx + 1] ?? null;
  const amount = Math.max(10, Math.round(safeBase * tier.multiplier));
  return {
    amount,
    multiplier: tier.multiplier,
    tierLabelBn: tier.labelBn,
    nextTierMin: next ? next.minWager : null,
  };
}

/**
 * Show ONLY the active reward for today's scheduled date (8/18/28),
 * or on non-reward dates show ONLY the single soonest upcoming date card.
 */
export function getVisibleRewardDays<T extends RewardDayState>(
  statuses: readonly T[],
): T[] {
  const claimable = statuses.filter((s) => s.status === 'claimable');
  if (claimable.length > 0) return claimable;
  const nextOnly = [...statuses].sort((a, b) => a.msRemaining - b.msRemaining)[0];
  return nextOnly ? [nextOnly] : [];
}
