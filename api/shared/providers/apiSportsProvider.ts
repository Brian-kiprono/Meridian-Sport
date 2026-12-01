import { z } from 'zod';
import type {
  AnalyticsOverview,
  Competition,
  EditorialArticle,
  Match,
  MatchDetails,
  MatchStatus,
  SearchResults,
  SportId,
  SportInfo,
  StandingsData,
} from '../../../src/types/sports';
import type { MatchesFilter, NewsFilter, SportsDataProvider } from './interface';

const ApiSportsFixtureSchema = z.object({
  fixture: z.object({
    id: z.number(),
    date: z.string(),
    venue: z.object({ name: z.string().nullable().optional() }).optional(),
    referee: z.string().nullable().optional(),
    status: z.object({
      short: z.string(),
      long: z.string(),
      elapsed: z.number().nullable().optional(),
    }),
  }),
  league: z.object({
    id: z.number(),
    name: z.string(),
    round: z.string().nullable().optional(),
  }),
  teams: z.object({
    home: z.object({ id: z.number(), name: z.string() }),
    away: z.object({ id: z.number(), name: z.string() }),
  }),
  goals: z.object({
    home: z.number().nullable(),
    away: z.number().nullable(),
  }),
});

const ApiSportsResponseSchema = z.object({
  response: z.array(ApiSportsFixtureSchema),
});

function mapFixtureStatus(short: string, elapsed?: number | null): { status: MatchStatus; detail: string } {
  if (['1H', '2H', 'ET', 'P', 'LIVE'].includes(short)) {
    return { status: 'live', detail: elapsed ? `${elapsed}' · ${short}` : short };
  }
  if (short === 'HT') return { status: 'halftime', detail: 'Half Time' };
  if (['FT', 'AET', 'PEN'].includes(short)) return { status: 'completed', detail: 'Full Time' };
  if (short === 'PST') return { status: 'postponed', detail: 'Postponed' };
  if (short === 'CANC' || short === 'ABD') return { status: 'cancelled', detail: 'Cancelled' };
  if (short === 'SUSP' || short === 'INT') return { status: 'delayed', detail: 'Delayed' };
  return { status: 'upcoming', detail: 'Scheduled' };
}

export class ApiSportsProvider implements SportsDataProvider {
  readonly id = 'api-sports';
  readonly name = 'API-Sports (v3)';
  readonly isDemo = false;
  readonly supportedSports: SportId[] = ['football', 'basketball'];

  private readonly footballBaseUrl = 'https://v3.football.api-sports.io';

  private get apiKey(): string {
    return (process.env.API_SPORTS_KEY ?? '').trim();
  }

  isConfigured(): boolean {
    return this.apiKey.length > 0;
  }

  private async fetchFootball<T>(path: string, schema: z.ZodType<T>): Promise<T> {
    if (!this.isConfigured()) {
      throw new Error('API_SPORTS_KEY is not configured.');
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);

    try {
      const response = await fetch(`${this.footballBaseUrl}${path}`, {
        headers: {
          'x-apisports-key': this.apiKey,
          Accept: 'application/json',
        },
        signal: controller.signal,
      });

      if (response.status === 429) {
        throw new Error('API-Sports daily quota or rate limit reached.');
      }
      if (!response.ok) {
        throw new Error(`API-Sports upstream error (${response.status}).`);
      }

      const json: unknown = await response.json();
      const parsed = schema.safeParse(json);
      if (!parsed.success) {
        throw new Error('API-Sports payload failed validation.');
      }
      return parsed.data;
    } finally {
      clearTimeout(timer);
    }
  }

  async getSports(): Promise<SportInfo[]> {
    return [
      {
        id: 'football',
        name: 'Football',
        shortName: 'Football',
        description: 'Live football fixtures and events via API-Sports.',
        activeCompetitions: 1,
        supportsLineups: true,
        supportsExpectedGoals: true,
      },
    ];
  }

  async getCompetitions(_sport?: SportId): Promise<Competition[]> {
    return [];
  }

  async getMatches(filter: MatchesFilter): Promise<Match[]> {
    if (filter.sport && filter.sport !== 'football') return [];
    const targetDate = filter.date ?? new Date().toISOString().slice(0, 10);
    const endpoint = filter.status === 'live' ? '/fixtures?live=all' : `/fixtures?date=${encodeURIComponent(targetDate)}`;
    const payload = await this.fetchFootball(endpoint, ApiSportsResponseSchema);

    return payload.response.slice(0, 40).map((row): Match => {
      const mapped = mapFixtureStatus(row.fixture.status.short, row.fixture.status.elapsed);
      return {
        id: `as-match-${row.fixture.id}`,
        sportId: 'football',
        competitionId: `as-league-${row.league.id}`,
        competitionName: row.league.name,
        round: row.league.round ?? 'Matchday',
        status: mapped.status,
        statusDetail: mapped.detail,
        kickoffUtc: row.fixture.date,
        venue: row.fixture.venue?.name ?? 'Venue TBD',
        referee: row.fixture.referee ?? undefined,
        home: {
          id: `as-team-${row.teams.home.id}`,
          name: row.teams.home.name,
          shortName: row.teams.home.name,
          code: row.teams.home.name.slice(0, 3).toUpperCase(),
          primaryColor: '#3B82F6',
          secondaryColor: '#FFFFFF',
          score: row.goals.home,
        },
        away: {
          id: `as-team-${row.teams.away.id}`,
          name: row.teams.away.name,
          shortName: row.teams.away.name,
          code: row.teams.away.name.slice(0, 3).toUpperCase(),
          primaryColor: '#64748B',
          secondaryColor: '#FFFFFF',
          score: row.goals.away,
        },
        footballMeta: {
          minute: row.fixture.status.elapsed ?? undefined,
        },
      };
    });
  }

  async getMatchDetails(_matchId: string): Promise<MatchDetails | null> {
    return null;
  }

  async getStandings(_competitionId: string): Promise<StandingsData | null> {
    return null;
  }

  async getTeam() {
    return null;
  }

  async getPlayer() {
    return null;
  }

  async getNews(_filter: NewsFilter): Promise<EditorialArticle[]> {
    return [];
  }

  async getAnalytics(): Promise<AnalyticsOverview> {
    throw new Error('Analytics overview requires multi-fixture aggregation.');
  }

  async search(query: string): Promise<SearchResults> {
    return { query, teams: [], players: [], competitions: [], matches: [], articles: [] };
  }
}
