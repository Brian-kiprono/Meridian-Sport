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

const FootballDataMatchSchema = z.object({
  id: z.number(),
  utcDate: z.string(),
  status: z.string(),
  matchday: z.number().nullable().optional(),
  venue: z.string().nullable().optional(),
  competition: z
    .object({
      id: z.number(),
      name: z.string(),
      code: z.string().optional(),
    })
    .optional(),
  homeTeam: z.object({
    id: z.number().nullable().optional(),
    name: z.string().nullable().optional(),
    shortName: z.string().nullable().optional(),
    tla: z.string().nullable().optional(),
  }),
  awayTeam: z.object({
    id: z.number().nullable().optional(),
    name: z.string().nullable().optional(),
    shortName: z.string().nullable().optional(),
    tla: z.string().nullable().optional(),
  }),
  score: z
    .object({
      fullTime: z
        .object({
          home: z.number().nullable().optional(),
          away: z.number().nullable().optional(),
        })
        .optional(),
      halfTime: z
        .object({
          home: z.number().nullable().optional(),
          away: z.number().nullable().optional(),
        })
        .optional(),
    })
    .optional(),
});

const FootballDataMatchesResponseSchema = z.object({
  matches: z.array(FootballDataMatchSchema),
});

function mapStatus(raw: string): { status: MatchStatus; detail: string } {
  switch (raw) {
    case 'IN_PLAY':
    case 'LIVE':
      return { status: 'live', detail: 'In Play' };
    case 'PAUSED':
      return { status: 'halftime', detail: 'Half Time' };
    case 'FINISHED':
      return { status: 'completed', detail: 'Full Time' };
    case 'POSTPONED':
      return { status: 'postponed', detail: 'Postponed' };
    case 'SUSPENDED':
      return { status: 'delayed', detail: 'Suspended / Delayed' };
    case 'CANCELLED':
      return { status: 'cancelled', detail: 'Cancelled' };
    default:
      return { status: 'upcoming', detail: 'Scheduled' };
  }
}

export class FootballDataOrgProvider implements SportsDataProvider {
  readonly id = 'football-data';
  readonly name = 'football-data.org (v4)';
  readonly isDemo = false;
  readonly supportedSports: SportId[] = ['football'];

  private readonly baseUrl = 'https://api.football-data.org/v4';

  private get apiKey(): string {
    return (process.env.FOOTBALL_DATA_API_KEY ?? '').trim();
  }

  isConfigured(): boolean {
    return this.apiKey.length > 0;
  }

  private async fetchJson<T>(path: string, schema: z.ZodType<T>): Promise<T> {
    if (!this.isConfigured()) {
      throw new Error('FOOTBALL_DATA_API_KEY is not configured.');
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);

    try {
      const response = await fetch(`${this.baseUrl}${path}`, {
        headers: {
          'X-Auth-Token': this.apiKey,
          Accept: 'application/json',
        },
        signal: controller.signal,
      });

      if (response.status === 429) {
        throw new Error('Upstream provider rate limit reached.');
      }
      if (!response.ok) {
        throw new Error(`Upstream football-data.org error (${response.status}).`);
      }

      const json: unknown = await response.json();
      const parsed = schema.safeParse(json);
      if (!parsed.success) {
        throw new Error('Upstream football-data.org response validation failed.');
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
        description: 'Live football coverage via football-data.org v4.',
        activeCompetitions: 1,
        supportsLineups: false,
        supportsExpectedGoals: false,
      },
    ];
  }

  async getCompetitions(sport?: SportId): Promise<Competition[]> {
    if (sport && sport !== 'football') return [];
    const CompSchema = z.object({
      competitions: z.array(
        z.object({
          id: z.number(),
          name: z.string(),
          code: z.string().nullable().optional(),
          area: z.object({ name: z.string() }).optional(),
          currentSeason: z
            .object({
              startDate: z.string().optional(),
              endDate: z.string().optional(),
              currentMatchday: z.number().nullable().optional(),
            })
            .nullable()
            .optional(),
        })
      ),
    });

    const data = await this.fetchJson('/competitions', CompSchema);
    return data.competitions.slice(0, 12).map((c) => ({
      id: `fd-${c.code ?? c.id}`,
      sportId: 'football',
      name: c.name,
      shortName: c.code ?? c.name.slice(0, 4).toUpperCase(),
      country: c.area?.name ?? 'International',
      region: 'Global',
      season: c.currentSeason?.startDate?.slice(0, 4) ?? '2026',
      availableSeasons: [c.currentSeason?.startDate?.slice(0, 4) ?? '2026'],
      format: 'league',
      primaryColor: '#3B82F6',
      tier: 1,
      description: `${c.name} live competition feed.`,
      currentStage: c.currentSeason?.currentMatchday ? `Matchday ${c.currentSeason.currentMatchday}` : 'Active Season',
    }));
  }

  async getMatches(filter: MatchesFilter): Promise<Match[]> {
    if (filter.sport && filter.sport !== 'football') return [];

    const params = new URLSearchParams();
    if (filter.date) {
      params.set('dateFrom', filter.date);
      params.set('dateTo', filter.date);
    }

    const query = params.toString() ? `?${params.toString()}` : '';
    const payload = await this.fetchJson(`/matches${query}`, FootballDataMatchesResponseSchema);

    return payload.matches
      .map((m): Match => {
        const mapped = mapStatus(m.status);
        const homeName = m.homeTeam.name ?? 'Home TBD';
        const awayName = m.awayTeam.name ?? 'Away TBD';
        return {
          id: `fd-match-${m.id}`,
          sportId: 'football',
          competitionId: `fd-${m.competition?.code ?? m.competition?.id ?? 'comp'}`,
          competitionName: m.competition?.name ?? 'Football Competition',
          round: m.matchday ? `Matchday ${m.matchday}` : 'Fixture',
          status: mapped.status,
          statusDetail: mapped.detail,
          kickoffUtc: m.utcDate,
          venue: m.venue ?? 'Venue TBD',
          home: {
            id: `fd-team-${m.homeTeam.id ?? 'home'}`,
            name: homeName,
            shortName: m.homeTeam.shortName ?? homeName,
            code: m.homeTeam.tla ?? homeName.slice(0, 3).toUpperCase(),
            primaryColor: '#3B82F6',
            secondaryColor: '#FFFFFF',
            score: m.score?.fullTime?.home ?? null,
          },
          away: {
            id: `fd-team-${m.awayTeam.id ?? 'away'}`,
            name: awayName,
            shortName: m.awayTeam.shortName ?? awayName,
            code: m.awayTeam.tla ?? awayName.slice(0, 3).toUpperCase(),
            primaryColor: '#64748B',
            secondaryColor: '#FFFFFF',
            score: m.score?.fullTime?.away ?? null,
          },
          footballMeta: {
            halfTimeScore:
              m.score?.halfTime?.home != null && m.score?.halfTime?.away != null
                ? { home: m.score.halfTime.home, away: m.score.halfTime.away }
                : undefined,
          },
        };
      })
      .filter((match) => {
        if (filter.status === 'live') return match.status === 'live' || match.status === 'halftime';
        if (filter.status === 'upcoming') return match.status === 'upcoming';
        if (filter.status === 'completed') return match.status === 'completed';
        if (filter.q) {
          const needle = filter.q.toLowerCase();
          return `${match.home.name} ${match.away.name} ${match.competitionName}`.toLowerCase().includes(needle);
        }
        return true;
      });
  }

  async getMatchDetails(matchId: string): Promise<MatchDetails | null> {
    if (!matchId.startsWith('fd-match-')) return null;
    const numericId = matchId.replace('fd-match-', '');
    const m = await this.fetchJson(`/matches/${numericId}`, FootballDataMatchSchema);
    const mapped = mapStatus(m.status);
    return {
      match: {
        id: matchId,
        sportId: 'football',
        competitionId: `fd-${m.competition?.code ?? m.competition?.id ?? 'comp'}`,
        competitionName: m.competition?.name ?? 'Football Competition',
        round: m.matchday ? `Matchday ${m.matchday}` : 'Fixture',
        status: mapped.status,
        statusDetail: mapped.detail,
        kickoffUtc: m.utcDate,
        venue: m.venue ?? 'Venue TBD',
        home: {
          id: `fd-team-${m.homeTeam.id ?? 'home'}`,
          name: m.homeTeam.name ?? 'Home',
          shortName: m.homeTeam.shortName ?? 'Home',
          code: m.homeTeam.tla ?? 'HOM',
          primaryColor: '#3B82F6',
          secondaryColor: '#FFFFFF',
          score: m.score?.fullTime?.home ?? null,
        },
        away: {
          id: `fd-team-${m.awayTeam.id ?? 'away'}`,
          name: m.awayTeam.name ?? 'Away',
          shortName: m.awayTeam.shortName ?? 'Away',
          code: m.awayTeam.tla ?? 'AWY',
          primaryColor: '#64748B',
          secondaryColor: '#FFFFFF',
          score: m.score?.fullTime?.away ?? null,
        },
      },
      events: [],
      commentary: [],
      statistics: [],
      statisticsUnavailableReason: 'Detailed event-level statistics require a tier with match-event feeds enabled.',
      lineupsUnavailableReason: 'Lineups were not included in this football-data.org tier response.',
      headToHead: { totalPlayed: 0, homeWins: 0, draws: 0, awayWins: 0, recentMeetings: [] },
      relatedArticles: [],
    };
  }

  async getStandings(competitionId: string): Promise<StandingsData | null> {
    const code = competitionId.replace(/^fd-/, '').toUpperCase();
    const StandingsResp = z.object({
      competition: z.object({ id: z.number(), name: z.string(), code: z.string().optional() }),
      season: z.object({ startDate: z.string().optional() }).optional(),
      standings: z.array(
        z.object({
          type: z.string(),
          table: z.array(
            z.object({
              position: z.number(),
              team: z.object({ id: z.number(), name: z.string(), shortName: z.string().optional(), tla: z.string().optional() }),
              playedGames: z.number(),
              won: z.number(),
              draw: z.number(),
              lost: z.number(),
              points: z.number(),
              goalsFor: z.number(),
              goalsAgainst: z.number(),
              goalDifference: z.number(),
            })
          ),
        })
      ),
    });

    const data = await this.fetchJson(`/competitions/${encodeURIComponent(code)}/standings`, StandingsResp);
    const total = data.standings.find((s) => s.type === 'TOTAL') ?? data.standings[0];
    if (!total) return null;

    return {
      competition: {
        id: competitionId,
        sportId: 'football',
        name: data.competition.name,
        shortName: data.competition.code ?? code,
        country: 'International',
        region: 'Europe',
        season: data.season?.startDate?.slice(0, 4) ?? '2026',
        availableSeasons: [data.season?.startDate?.slice(0, 4) ?? '2026'],
        format: 'league',
        primaryColor: '#3B82F6',
        tier: 1,
        description: data.competition.name,
        currentStage: 'League Table',
      },
      season: data.season?.startDate?.slice(0, 4) ?? '2026',
      updatedAt: new Date().toISOString(),
      table: total.table.map((row) => ({
        position: row.position,
        teamId: `fd-team-${row.team.id}`,
        teamName: row.team.name,
        teamCode: row.team.tla ?? row.team.name.slice(0, 3).toUpperCase(),
        primaryColor: '#3B82F6',
        played: row.playedGames,
        won: row.won,
        drawn: row.draw,
        lost: row.lost,
        goalsFor: row.goalsFor,
        goalsAgainst: row.goalsAgainst,
        goalDifference: row.goalDifference,
        points: row.points,
        form: [],
      })),
    };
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
    throw new Error('Analytics aggregation is unavailable on free football-data.org endpoints.');
  }

  async search(query: string): Promise<SearchResults> {
    return { query, teams: [], players: [], competitions: [], matches: [], articles: [] };
  }
}
