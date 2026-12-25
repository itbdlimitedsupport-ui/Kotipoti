export interface FreeToGameItem {
  id: number;
  title: string;
  thumbnail: string;
  short_description: string;
  game_url: string;
  genre: string;
  platform: string;
  publisher: string;
  developer: string;
  release_date: string;
}

export interface FreeGamesResult {
  games: FreeToGameItem[];
  source: 'live-api' | 'cached' | 'fallback';
  fetchedAt: string;
}

const API_URL = 'https://www.freetogame.com/api/games?platform=pc';
const CACHE_KEY = 'kotipoti_freetogame_cache_v1';
const CACHE_TTL_MS = 30 * 60 * 1000;

const FALLBACK_GAMES: FreeToGameItem[] = [
  {
    id: 540,
    title: 'Overwatch',
    thumbnail: 'https://www.freetogame.com/g/540/thumbnail.jpg',
    short_description: 'A hero-focused first-person team shooter from Blizzard Entertainment.',
    game_url: 'https://www.freetogame.com/open/overwatch',
    genre: 'Shooter',
    platform: 'PC (Windows)',
    publisher: 'Activision Blizzard',
    developer: 'Blizzard Entertainment',
    release_date: '2022-10-04',
  },
  {
    id: 516,
    title: 'PUBG: BATTLEGROUNDS',
    thumbnail: 'https://www.freetogame.com/g/516/thumbnail.jpg',
    short_description: 'Battle royale shooter where players fight to be the last squad standing.',
    game_url: 'https://www.freetogame.com/open/pubg',
    genre: 'Shooter',
    platform: 'PC (Windows)',
    publisher: 'KRAFTON, Inc.',
    developer: 'KRAFTON, Inc.',
    release_date: '2022-01-12',
  },
  {
    id: 508,
    title: 'Enlisted',
    thumbnail: 'https://www.freetogame.com/g/508/thumbnail.jpg',
    short_description: 'Squad-based MMO shooter recreating famous historical battles.',
    game_url: 'https://www.freetogame.com/open/enlisted',
    genre: 'Shooter',
    platform: 'PC (Windows)',
    publisher: 'Gaijin Entertainment',
    developer: 'Darkflow Software',
    release_date: '2021-04-08',
  },
  {
    id: 345,
    title: 'Forge of Empires',
    thumbnail: 'https://www.freetogame.com/g/345/thumbnail.jpg',
    short_description: 'Build and expand a thriving empire across historical eras.',
    game_url: 'https://www.freetogame.com/open/forge-of-empires',
    genre: 'Strategy',
    platform: 'PC (Windows)',
    publisher: 'InnoGames',
    developer: 'InnoGames',
    release_date: '2012-04-17',
  },
];

function isValidGame(raw: unknown): raw is FreeToGameItem {
  if (!raw || typeof raw !== 'object') return false;
  const g = raw as Record<string, unknown>;
  return (
    typeof g.id === 'number' &&
    typeof g.title === 'string' &&
    typeof g.thumbnail === 'string' &&
    typeof g.game_url === 'string' &&
    typeof g.genre === 'string'
  );
}

export async function fetchFreePcGames(forceRefresh = false): Promise<FreeGamesResult> {
  if (!forceRefresh) {
    try {
      const saved = window.localStorage.getItem(CACHE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as { games: FreeToGameItem[]; fetchedAt: string; ts: number };
        if (Date.now() - parsed.ts < CACHE_TTL_MS && Array.isArray(parsed.games) && parsed.games.length > 0) {
          return { games: parsed.games, source: 'cached', fetchedAt: parsed.fetchedAt };
        }
      }
    } catch {
      // Ignore storage errors
    }
  }

  try {
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 8000);
    const res = await fetch(API_URL, { signal: controller.signal });
    window.clearTimeout(timeout);

    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const payload = (await res.json()) as unknown;
    if (!Array.isArray(payload)) throw new Error('Invalid API payload');

    const cleaned = payload.filter(isValidGame).slice(0, 60);
    if (cleaned.length === 0) throw new Error('No games returned');

    const fetchedAt = new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
    try {
      window.localStorage.setItem(CACHE_KEY, JSON.stringify({ games: cleaned, fetchedAt, ts: Date.now() }));
    } catch {
      // Quota or private mode
    }
    return { games: cleaned, source: 'live-api', fetchedAt };
  } catch {
    return {
      games: FALLBACK_GAMES,
      source: 'fallback',
      fetchedAt: 'Offline Fallback',
    };
  }
}
