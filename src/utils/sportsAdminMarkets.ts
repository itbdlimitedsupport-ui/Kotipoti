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
  { day: 8, amount: 88, labelBn: '৮ তারিখ পুরস্কার দিবস', shortBn: '8 তারিখ' },
  { day: 18, amount: 188, labelBn: '১৮ তারিখ পুরস্কার দিবস', shortBn: '18 তারিখ' },
  { day: 28, amount: 288, labelBn: '২৮ তারিখ পুরস্কার দিবস', shortBn: '28 তারিখ' },
] as const;

export interface RewardDayState {
  day: 8 | 18 | 28;
  rewardId: string;
  labelBn: string;
  shortBn: string;
  amount: number;
  status: 'claimable' | 'claimed' | 'upcoming' | 'passed';
  daysLeft: number;
}

export function getRewardDayStatuses(
  claimedRewardIds: readonly string[],
  now = new Date(),
): RewardDayState[] {
  const year = now.getFullYear();
  const month = now.getMonth() + 1;
  const today = now.getDate();
  const pad = (n: number) => String(n).padStart(2, '0');
  const claimedSet = new Set(claimedRewardIds);

  return REWARD_DAYS.map((cfg) => {
    const rewardId = `reward_day_${year}_${pad(month)}_${pad(cfg.day)}`;
    if (claimedSet.has(rewardId)) {
      return {
        ...cfg,
        rewardId,
        status: 'claimed' as const,
        daysLeft: 0,
      };
    }
    if (today === cfg.day) {
      return {
        ...cfg,
        rewardId,
        status: 'claimable' as const,
        daysLeft: 0,
      };
    }
    if (today < cfg.day) {
      return {
        ...cfg,
        rewardId,
        status: 'upcoming' as const,
        daysLeft: cfg.day - today,
      };
    }
    // Passed for this month -> show days until next month's date
    const nextMonthDate = new Date(year, month, cfg.day);
    const diffMs = nextMonthDate.getTime() - new Date(year, month - 1, today).getTime();
    const daysLeft = Math.max(1, Math.round(diffMs / 86_400_000));
    return {
      ...cfg,
      rewardId,
      status: 'passed' as const,
      daysLeft,
    };
  });
}
