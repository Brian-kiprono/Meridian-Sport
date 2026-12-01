import { z } from 'zod';
import type {
  AnalyticsOverview,
  Competition,
  EditorialArticle,
  Match,
  MatchDetails,
  SearchResults,
  SportId,
  SportInfo,
  StandingsData,
} from '../../../src/types/sports';
import type { MatchesFilter, NewsFilter, SportsDataProvider } from './interface';

const SportsDbEventsSchema = z.object({
  events: z
    .array(
      z.object({
        idEvent: z.string(),
        strEvent: z.string(),
        strLeague: z.string().nullable().optional(),
        strSport: z.string().nullable().optional(),
        dateEvent: z.string().nullable().optional(),
        strTime: z.string().nullable().optional(),
        strVenue: z.string().nullable().optional(),
        idHomeTeam: z.string().nullable().optional(),
        idAwayTeam: z.string().nullable().optional(),
        strHomeTeam: z.string().nullable().optional(),
        strAwayTeam: z.string().nullable().optional(),
        intHomeScore: z.string().nullable().optional(),
        intAwayScore: z.string().nullable().optional(),
        strStatus: z.string().nullable().optional(),
      })
    )
    .nullable(),
});

export class TheSportsDbProvider implements SportsDataProvider {
  readonly id = 'thesportsdb';
  readonly name = 'TheSportsDB';
  readonly isDemo = false;
  readonly supportedSports: SportId[] = ['football', 'basketball', 'tennis', 'cricket', 'rugby', 'american-football'];

  private get apiKey(): string {
    return (process.env.THESPORTSDB_API_KEY ?? '').trim();
  }

  isConfigured(): boolean {
    return this.apiKey.length > 0;
  }

  async getSports(): Promise<SportInfo[]> {
    return [];
  }

  async getCompetitions(_sport?: SportId): Promise<Competition[]> {
    return [];
  }

  async getMatches(filter: MatchesFilter): Promise<Match[]> {
    if (!this.isConfigured()) return [];
    const targetDate = filter.date ?? new Date().toISOString().slice(0, 10);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);

    try {
      const url = `https://www.thesportsdb.com/api/v1/json/${encodeURIComponent(this.apiKey)}/eventsday.php?d=${encodeURIComponent(targetDate)}`;
      const res = await fetch(url, { signal: controller.signal });
      if (!res.ok) throw new Error(`TheSportsDB error (${res.status}).`);
      const json: unknown = await res.json();
      const parsed = SportsDbEventsSchema.safeParse(json);
      if (!parsed.success || !parsed.data.events) return [];

      return parsed.data.events.slice(0, 30).map((ev): Match => {
        const homeScore = ev.intHomeScore != null && ev.intHomeScore !== '' ? Number(ev.intHomeScore) : null;
        const awayScore = ev.intAwayScore != null && ev.intAwayScore !== '' ? Number(ev.intAwayScore) : null;
        const completed = ev.strStatus === 'Match Finished' || (homeScore !== null && awayScore !== null);

        return {
          id: `tsdb-${ev.idEvent}`,
          sportId: 'football',
          competitionId: 'tsdb-comp',
          competitionName: ev.strLeague ?? 'Sports Competition',
          round: 'Fixture',
          status: completed ? 'completed' : 'upcoming',
          statusDetail: completed ? 'Full Time' : 'Scheduled',
          kickoffUtc: `${ev.dateEvent ?? targetDate}T${ev.strTime ?? '15:00:00'}Z`,
          venue: ev.strVenue ?? 'Venue TBD',
          home: {
            id: `tsdb-team-${ev.idHomeTeam ?? 'home'}`,
            name: ev.strHomeTeam ?? 'Home',
            shortName: ev.strHomeTeam ?? 'Home',
            code: (ev.strHomeTeam ?? 'HOM').slice(0, 3).toUpperCase(),
            primaryColor: '#3B82F6',
            secondaryColor: '#FFFFFF',
            score: homeScore,
          },
          away: {
            id: `tsdb-team-${ev.idAwayTeam ?? 'away'}`,
            name: ev.strAwayTeam ?? 'Away',
            shortName: ev.strAwayTeam ?? 'Away',
            code: (ev.strAwayTeam ?? 'AWY').slice(0, 3).toUpperCase(),
            primaryColor: '#64748B',
            secondaryColor: '#FFFFFF',
            score: awayScore,
          },
        };
      });
    } finally {
      clearTimeout(timer);
    }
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
    throw new Error('Analytics unavailable on TheSportsDB.');
  }

  async search(query: string): Promise<SearchResults> {
    return { query, teams: [], players: [], competitions: [], matches: [], articles: [] };
  }
}
