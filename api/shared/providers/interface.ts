import type {
  AnalyticsOverview,
  Competition,
  EditorialArticle,
  Match,
  MatchDetails,
  Player,
  SearchResults,
  SportId,
  SportInfo,
  StandingsData,
  Team,
} from '../../../src/types/sports';

export interface MatchesFilter {
  sport?: SportId;
  competitionId?: string;
  status?: 'all' | 'live' | 'upcoming' | 'completed' | 'disrupted';
  date?: string;
  teamId?: string;
  q?: string;
}

export interface NewsFilter {
  sport?: SportId;
  competitionId?: string;
  teamId?: string;
}

export interface SportsDataProvider {
  readonly id: string;
  readonly name: string;
  readonly isDemo: boolean;
  readonly supportedSports: SportId[];
  isConfigured(): boolean;
  getSports(): Promise<SportInfo[]>;
  getCompetitions(sport?: SportId): Promise<Competition[]>;
  getMatches(filter: MatchesFilter): Promise<Match[]>;
  getMatchDetails(matchId: string): Promise<MatchDetails | null>;
  getStandings(competitionId: string, season?: string): Promise<StandingsData | null>;
  getTeam(teamId: string): Promise<{ team: Team; fixtures: Match[]; results: Match[]; squad: Player[]; articles: EditorialArticle[] } | null>;
  getPlayer(playerId: string): Promise<{ player: Player; team: Team | null; articles: EditorialArticle[] } | null>;
  getNews(filter: NewsFilter): Promise<EditorialArticle[]>;
  getAnalytics(): Promise<AnalyticsOverview>;
  search(query: string): Promise<SearchResults>;
}
