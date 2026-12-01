import { apiRateLimiter } from './cache';
import {
  MatchesQuerySchema,
  NewsQuerySchema,
  SafeIdSchema,
  SearchQuerySchema,
  SportIdSchema,
  StandingsQuerySchema,
} from './schemas';
import { sportsService } from './sportsService';

export interface ApiRequestInput {
  method: string;
  path: string;
  query: Record<string, string | undefined>;
  clientIp: string;
}

export interface ApiResponseOutput {
  status: number;
  headers: Record<string, string>;
  body: unknown;
}

const SECURITY_HEADERS: Record<string, string> = {
  'Content-Type': 'application/json; charset=utf-8',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Cache-Control': 'public, max-age=15, stale-while-revalidate=30',
};

function badRequest(message: string): ApiResponseOutput {
  return {
    status: 400,
    headers: { ...SECURITY_HEADERS, 'Cache-Control': 'no-store' },
    body: { error: message },
  };
}

function notFound(message = 'Resource not found'): ApiResponseOutput {
  return {
    status: 404,
    headers: { ...SECURITY_HEADERS, 'Cache-Control': 'no-store' },
    body: { error: message },
  };
}

export async function handleApiRequest(input: ApiRequestInput): Promise<ApiResponseOutput> {
  if (input.method !== 'GET' && input.method !== 'HEAD') {
    return {
      status: 405,
      headers: { ...SECURITY_HEADERS, 'Cache-Control': 'no-store' },
      body: { error: 'Method not allowed' },
    };
  }

  const rate = apiRateLimiter.allow(input.clientIp || 'anonymous', 120, 60_000);
  if (!rate.allowed) {
    return {
      status: 429,
      headers: {
        ...SECURITY_HEADERS,
        'Cache-Control': 'no-store',
        'Retry-After': String(Math.max(1, Math.ceil((rate.resetAt - Date.now()) / 1000))),
      },
      body: { error: 'Rate limit exceeded. Please retry shortly.' },
    };
  }

  const cleanPath = input.path.replace(/^\/api/, '').replace(/\/+$/, '') || '/';

  try {
    if (cleanPath === '/health') {
      return {
        status: 200,
        headers: { ...SECURITY_HEADERS, 'Cache-Control': 'no-store' },
        body: sportsService.getHealth(),
      };
    }

    if (cleanPath === '/sports') {
      return {
        status: 200,
        headers: SECURITY_HEADERS,
        body: await sportsService.getSports(),
      };
    }

    if (cleanPath === '/competitions') {
      const sportRaw = input.query.sport;
      let sport: ReturnType<typeof SportIdSchema.parse> | undefined;
      if (sportRaw) {
        const parsed = SportIdSchema.safeParse(sportRaw);
        if (!parsed.success) return badRequest('Invalid sport parameter.');
        sport = parsed.data;
      }
      return {
        status: 200,
        headers: SECURITY_HEADERS,
        body: await sportsService.getCompetitions(sport),
      };
    }

    if (cleanPath === '/matches') {
      const parsed = MatchesQuerySchema.safeParse(input.query);
      if (!parsed.success) {
        return badRequest('Invalid match query parameters.');
      }
      return {
        status: 200,
        headers: SECURITY_HEADERS,
        body: await sportsService.getMatches(parsed.data),
      };
    }

    if (cleanPath.startsWith('/matches/')) {
      const id = cleanPath.slice('/matches/'.length);
      const parsedId = SafeIdSchema.safeParse(id);
      if (!parsedId.success) return badRequest('Invalid match identifier.');
      const result = await sportsService.getMatchDetails(parsedId.data);
      if (!result.data) return notFound('Match not found.');
      return { status: 200, headers: SECURITY_HEADERS, body: result };
    }

    if (cleanPath === '/standings') {
      const parsed = StandingsQuerySchema.safeParse(input.query);
      if (!parsed.success || !parsed.data.competitionId) {
        return badRequest('A valid competitionId query parameter is required.');
      }
      const result = await sportsService.getStandings(parsed.data.competitionId, parsed.data.season);
      if (!result.data) return notFound('Competition standings not found.');
      return { status: 200, headers: SECURITY_HEADERS, body: result };
    }

    if (cleanPath.startsWith('/teams/')) {
      const id = cleanPath.slice('/teams/'.length);
      const parsedId = SafeIdSchema.safeParse(id);
      if (!parsedId.success) return badRequest('Invalid team identifier.');
      const result = await sportsService.getTeam(parsedId.data);
      if (!result.data) return notFound('Team not found.');
      return { status: 200, headers: SECURITY_HEADERS, body: result };
    }

    if (cleanPath.startsWith('/players/')) {
      const id = cleanPath.slice('/players/'.length);
      const parsedId = SafeIdSchema.safeParse(id);
      if (!parsedId.success) return badRequest('Invalid player identifier.');
      const result = await sportsService.getPlayer(parsedId.data);
      if (!result.data) return notFound('Player not found.');
      return { status: 200, headers: SECURITY_HEADERS, body: result };
    }

    if (cleanPath === '/news') {
      const parsed = NewsQuerySchema.safeParse(input.query);
      if (!parsed.success) return badRequest('Invalid news filter.');
      return {
        status: 200,
        headers: SECURITY_HEADERS,
        body: await sportsService.getNews(parsed.data),
      };
    }

    if (cleanPath === '/analytics') {
      return {
        status: 200,
        headers: SECURITY_HEADERS,
        body: await sportsService.getAnalytics(),
      };
    }

    if (cleanPath === '/search') {
      const parsed = SearchQuerySchema.safeParse(input.query);
      if (!parsed.success) return badRequest('Query parameter q is required (1-80 chars).');
      return {
        status: 200,
        headers: SECURITY_HEADERS,
        body: await sportsService.search(parsed.data.q),
      };
    }

    return notFound('Unknown API endpoint.');
  } catch (err) {
    console.error('[API Error]', cleanPath, err instanceof Error ? err.message : 'Unknown error');
    return {
      status: 500,
      headers: { ...SECURITY_HEADERS, 'Cache-Control': 'no-store' },
      body: { error: 'Unable to fulfill sports data request at this time.' },
    };
  }
}
