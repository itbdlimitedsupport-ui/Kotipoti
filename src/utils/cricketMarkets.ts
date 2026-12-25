/**
 * Pure Free-to-Play Cricket Multi-Market builder & ball-by-ball simulator.
 * Strictly virtual points for interactive entertainment — no real-money wagering.
 */

export type CricketMarketGroup = 'all' | 'main' | 'overs' | 'balls' | 'boundaries' | 'players';

export interface CricketMarketOption {
  id: string;
  label: string;
  odds: number;
  marketId: string;
  marketTitle: string;
  group: Exclude<CricketMarketGroup, 'all'>;
}

export interface CricketMarketCard {
  id: string;
  title: string;
  group: Exclude<CricketMarketGroup, 'all'>;
  columns: 2 | 3;
  options: CricketMarketOption[];
}

export interface CricketLiveState {
  inning: string;
  battingTeam: string;
  bowlingTeam: string;
  battingScore: number;
  battingWickets: number;
  bowlingScore: number;
  bowlingWickets: number;
  completedOvers: number;
  ballsInOver: number;
  currentOverRuns: number;
  totalFours: number;
  batter1Name: string;
  batter1Runs: number;
  batter1CaughtOut: boolean;
  batter2Name: string;
  batter2Runs: number;
  batter2CaughtOut: boolean;
  lastBallLabel: string;
  overHistory: string[];
}

export type BallOutcomeKey = 'dot' | '1' | '2' | '4' | '6' | 'wicket';

export interface SimulatedBallResult {
  key: BallOutcomeKey;
  label: string;
  runs: number;
  isWicket: boolean;
  isBoundaryFour: boolean;
  isCaughtOut: boolean;
  nextState: CricketLiveState;
  completedOverSummary?: {
    overNumber: number;
    totalRuns: number;
  };
}

export function formatOvers(completedOvers: number, ballsInOver: number): string {
  return `${completedOvers}.${ballsInOver}`;
}

export function createInitialCricketState(params: {
  homeTeam: string;
  awayTeam: string;
  seed?: number;
}): CricketLiveState {
  const s = Math.abs(params.seed ?? 17);
  const battingFirstScore = 112 + (s % 68);
  const battingFirstWkts = 2 + (s % 4);
  const bowlingScore = 148 + ((s * 3) % 90);
  const bowlingWkts = 3 + ((s * 2) % 4);

  const cricketBatters = [
    ['Litton Das', 'Towhid Hridoy'],
    ['Najmul Shanto', 'Mehidy Miraz'],
    ['Smriti Mandhana', 'Harmanpreet Kaur'],
    ['Marizanne Kapp', 'Laura Wolvaardt'],
    ['Babar Azam', 'Mohammad Rizwan'],
    ['Virat Kohli', 'Shubman Gill'],
  ];
  const pair = cricketBatters[s % cricketBatters.length];

  return {
    inning: '1st Inn',
    battingTeam: params.homeTeam,
    bowlingTeam: params.awayTeam,
    battingScore: battingFirstScore,
    battingWickets: battingFirstWkts,
    bowlingScore,
    bowlingWickets: bowlingWkts,
    completedOvers: 12 + (s % 8),
    ballsInOver: s % 5,
    currentOverRuns: (s % 4) * 2,
    totalFours: 10 + (s % 9),
    batter1Name: pair[0],
    batter1Runs: 24 + (s % 35),
    batter1CaughtOut: false,
    batter2Name: pair[1],
    batter2Runs: 16 + ((s * 2) % 28),
    batter2CaughtOut: false,
    lastBallLabel: '1',
    overHistory: ['1', '•', '4', '1'].slice(0, Math.max(1, s % 5)),
  };
}

export function buildCricketMarkets(params: {
  matchId: string;
  homeTeam: string;
  awayTeam: string;
  homeOdds: number;
  awayOdds: number;
  state: CricketLiveState;
}): CricketMarketCard[] {
  const { matchId, homeTeam, awayTeam, homeOdds, awayOdds, state } = params;
  const activeOverNum = state.completedOvers + 1;
  const targetLine = state.currentOverRuns > 7 ? state.currentOverRuns + 3.5 : 7.5;
  const overTitle = `Over ${activeOverNum} Total Runs (Over / Under ${targetLine})`;
  const ballTitle = `Next Ball (${state.completedOvers}.${state.ballsInOver + 1}) Outcome`;

  return [
    {
      id: `${matchId}_moneyline`,
      title: '2 Way Money Line Winner',
      group: 'main',
      columns: 2,
      options: [
        {
          id: `${matchId}_ml_home`,
          label: homeTeam,
          odds: homeOdds,
          marketId: `${matchId}_moneyline`,
          marketTitle: '2 Way Money Line Winner',
          group: 'main',
        },
        {
          id: `${matchId}_ml_away`,
          label: awayTeam,
          odds: awayOdds,
          marketId: `${matchId}_moneyline`,
          marketTitle: '2 Way Money Line Winner',
          group: 'main',
        },
      ],
    },
    {
      id: `${matchId}_over_${activeOverNum}`,
      title: overTitle,
      group: 'overs',
      columns: 2,
      options: [
        {
          id: `${matchId}_ov_under`,
          label: `Under ${targetLine}`,
          odds: 1.88,
          marketId: `${matchId}_over_${activeOverNum}`,
          marketTitle: overTitle,
          group: 'overs',
        },
        {
          id: `${matchId}_ov_over`,
          label: `Over ${targetLine}`,
          odds: 1.92,
          marketId: `${matchId}_over_${activeOverNum}`,
          marketTitle: overTitle,
          group: 'overs',
        },
      ],
    },
    {
      id: `${matchId}_next_ball`,
      title: ballTitle,
      group: 'balls',
      columns: 3,
      options: [
        {
          id: `${matchId}_ball_dot`,
          label: 'ডট (0)',
          odds: 2.35,
          marketId: `${matchId}_next_ball`,
          marketTitle: ballTitle,
          group: 'balls',
        },
        {
          id: `${matchId}_ball_1`,
          label: '১ রান',
          odds: 2.25,
          marketId: `${matchId}_next_ball`,
          marketTitle: ballTitle,
          group: 'balls',
        },
        {
          id: `${matchId}_ball_2`,
          label: '২ রান',
          odds: 4.4,
          marketId: `${matchId}_next_ball`,
          marketTitle: ballTitle,
          group: 'balls',
        },
        {
          id: `${matchId}_ball_4`,
          label: 'চার (4)',
          odds: 5.2,
          marketId: `${matchId}_next_ball`,
          marketTitle: ballTitle,
          group: 'balls',
        },
        {
          id: `${matchId}_ball_6`,
          label: 'ছয় (6)',
          odds: 7.5,
          marketId: `${matchId}_next_ball`,
          marketTitle: ballTitle,
          group: 'balls',
        },
        {
          id: `${matchId}_ball_wicket`,
          label: 'আউট (W)',
          odds: 9.0,
          marketId: `${matchId}_next_ball`,
          marketTitle: ballTitle,
          group: 'balls',
        },
      ],
    },
    {
      id: `${matchId}_fours_oddeven`,
      title: 'Total Fours Odd Even',
      group: 'boundaries',
      columns: 2,
      options: [
        {
          id: `${matchId}_fours_odd`,
          label: 'Odd',
          odds: 1.83,
          marketId: `${matchId}_fours_oddeven`,
          marketTitle: 'Total Fours Odd Even',
          group: 'boundaries',
        },
        {
          id: `${matchId}_fours_even`,
          label: 'Even',
          odds: 1.83,
          marketId: `${matchId}_fours_oddeven`,
          marketTitle: 'Total Fours Odd Even',
          group: 'boundaries',
        },
      ],
    },
    {
      id: `${matchId}_player_caught`,
      title: '1st Innings Player Caught Out',
      group: 'players',
      columns: 2,
      options: [
        {
          id: `${matchId}_p1_caught_no`,
          label: `${state.batter1Name} - No`,
          odds: 1.87,
          marketId: `${matchId}_player_caught`,
          marketTitle: '1st Innings Player Caught Out',
          group: 'players',
        },
        {
          id: `${matchId}_p1_caught_yes`,
          label: `${state.batter1Name} - Yes`,
          odds: 1.69,
          marketId: `${matchId}_player_caught`,
          marketTitle: '1st Innings Player Caught Out',
          group: 'players',
        },
        {
          id: `${matchId}_p2_caught_no`,
          label: `${state.batter2Name} - No`,
          odds: 1.98,
          marketId: `${matchId}_player_caught`,
          marketTitle: '1st Innings Player Caught Out',
          group: 'players',
        },
        {
          id: `${matchId}_p2_caught_yes`,
          label: `${state.batter2Name} - Yes`,
          odds: 1.61,
          marketId: `${matchId}_player_caught`,
          marketTitle: '1st Innings Player Caught Out',
          group: 'players',
        },
      ],
    },
    {
      id: `${matchId}_player_runs_oe`,
      title: 'Player 1st Innings Total Runs Odd Even',
      group: 'players',
      columns: 2,
      options: [
        {
          id: `${matchId}_p1_runs_odd`,
          label: `${state.batter1Name} - Odd`,
          odds: 1.88,
          marketId: `${matchId}_player_runs_oe`,
          marketTitle: 'Player 1st Innings Total Runs Odd Even',
          group: 'players',
        },
        {
          id: `${matchId}_p1_runs_even`,
          label: `${state.batter1Name} - Even`,
          odds: 1.8,
          marketId: `${matchId}_player_runs_oe`,
          marketTitle: 'Player 1st Innings Total Runs Odd Even',
          group: 'players',
        },
        {
          id: `${matchId}_p2_runs_odd`,
          label: `${state.batter2Name} - Odd`,
          odds: 1.79,
          marketId: `${matchId}_player_runs_oe`,
          marketTitle: 'Player 1st Innings Total Runs Odd Even',
          group: 'players',
        },
        {
          id: `${matchId}_p2_runs_even`,
          label: `${state.batter2Name} - Even`,
          odds: 1.89,
          marketId: `${matchId}_player_runs_oe`,
          marketTitle: 'Player 1st Innings Total Runs Odd Even',
          group: 'players',
        },
      ],
    },
  ];
}

export function simulateNextBall(
  state: CricketLiveState,
  rollInput?: number,
): SimulatedBallResult {
  const roll = Math.max(0, Math.min(0.9999, rollInput ?? Math.random()));
  let key: BallOutcomeKey;
  let label: string;
  let runs = 0;
  let isWicket = false;
  let isBoundaryFour = false;
  let isCaughtOut = false;

  if (roll < 0.30) {
    key = 'dot';
    label = '•';
  } else if (roll < 0.62) {
    key = '1';
    label = '1';
    runs = 1;
  } else if (roll < 0.76) {
    key = '2';
    label = '2';
    runs = 2;
  } else if (roll < 0.87) {
    key = '4';
    label = '4';
    runs = 4;
    isBoundaryFour = true;
  } else if (roll < 0.93) {
    key = '6';
    label = '6';
    runs = 6;
  } else {
    key = 'wicket';
    label = 'W';
    isWicket = true;
    isCaughtOut = roll >= 0.955;
  }

  const nextBallsRaw = state.ballsInOver + 1;
  const overCompleted = nextBallsRaw >= 6;
  const updatedOverRuns = state.currentOverRuns + runs;
  const completedOverSummary = overCompleted
    ? { overNumber: state.completedOvers + 1, totalRuns: updatedOverRuns }
    : undefined;

  const nextState: CricketLiveState = {
    ...state,
    battingScore: state.battingScore + runs,
    battingWickets: Math.min(10, state.battingWickets + (isWicket ? 1 : 0)),
    completedOvers: overCompleted ? state.completedOvers + 1 : state.completedOvers,
    ballsInOver: overCompleted ? 0 : nextBallsRaw,
    currentOverRuns: overCompleted ? 0 : updatedOverRuns,
    totalFours: state.totalFours + (isBoundaryFour ? 1 : 0),
    batter1Runs: state.batter1Runs + runs,
    batter1CaughtOut: state.batter1CaughtOut || isCaughtOut,
    lastBallLabel: label,
    overHistory: overCompleted ? [label] : [...state.overHistory.slice(-5), label],
  };

  return {
    key,
    label,
    runs,
    isWicket,
    isBoundaryFour,
    isCaughtOut,
    nextState,
    completedOverSummary,
  };
}

export function evaluateBallPick(
  optionId: string,
  outcome: BallOutcomeKey,
  odds: number,
  stake: number,
): number {
  const expectedKey: BallOutcomeKey | null = optionId.endsWith('_ball_dot')
    ? 'dot'
    : optionId.endsWith('_ball_1')
      ? '1'
      : optionId.endsWith('_ball_2')
        ? '2'
        : optionId.endsWith('_ball_4')
          ? '4'
          : optionId.endsWith('_ball_6')
            ? '6'
            : optionId.endsWith('_ball_wicket')
              ? 'wicket'
              : null;

  if (!expectedKey || stake <= 0) return 0;
  return expectedKey === outcome ? Math.round(stake * odds) : 0;
}
