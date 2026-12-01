import type {
  AnalyticsOverview,
  Competition,
  DataEnvelope,
  EditorialArticle,
  Match,
  MatchDetails,
  Player,
  ProviderHealthStatus,
  SearchResults,
  SportId,
  SportInfo,
  StandingsData,
  Team,
} from '../../types/sports';

export interface MatchesQueryParams {
  sport?: SportId;
  competitionId?: string;
  status?: 'all' | 'live' | 'upcoming' | 'completed' | 'disrupted';
  date?: string;
  teamId?: string;
  q?: string;
}

async function fetchApiJson<T>(path: string, signal?: AbortSignal): Promise<T> {
  const response = await fetch(path, {
    method: 'GET',
    headers: { Accept: 'application/json' },
    signal,
  });

  if (!response.ok) {
    let message = `Request failed (${response.status})`;
    try {
      const errBody = (await response.json()) as { error?: string };
      if (errBody?.error) message = errBody.error;
    } catch {
      // ignore json parse failure
    }
    throw new Error(message);
  }

  return (await response.json()) as T;
}

function toQueryString(params: Record<string, string | undefined>): string {
  const sp = new URLSearchParams();
  Object.entries(params).forEach(([key, val]) => {
    if (val !== undefined && val !== '') sp.set(key, val);
  });
  const s = sp.toString();
  return s ? `?${s}` : '';
}

export const sportsApiClient = {
  getHealth(signal?: AbortSignal) {
    return fetchApiJson<ProviderHealthStatus>('/api/health', signal);
  },

  getSports(signal?: AbortSignal) {
    return fetchApiJson<DataEnvelope<SportInfo[]>>('/api/sports', signal);
  },

  getCompetitions(sport?: SportId, signal?: AbortSignal) {
    return fetchApiJson<DataEnvelope<Competition[]>>(
      `/api/competitions${toQueryString({ sport })}`,
      signal
    );
  },

  getMatches(params: MatchesQueryParams, signal?: AbortSignal) {
    return fetchApiJson<DataEnvelope<Match[]>>(
      `/api/matches${toQueryString({
        sport: params.sport,
        competitionId: params.competitionId,
        status: params.status,
        date: params.date,
        teamId: params.teamId,
        q: params.q,
      })}`,
      signal
    );
  },

  getMatchDetails(matchId: string, signal?: AbortSignal) {
    return fetchApiJson<DataEnvelope<MatchDetails>>(`/api/matches/${encodeURIComponent(matchId)}`, signal);
  },

  getStandings(competitionId: string, season?: string, signal?: AbortSignal) {
    return fetchApiJson<DataEnvelope<StandingsData>>(
      `/api/standings${toQueryString({ competitionId, season })}`,
      signal
    );
  },

  getTeam(teamId: string, signal?: AbortSignal) {
    return fetchApiJson<
      DataEnvelope<{
        team: Team;
        fixtures: Match[];
        results: Match[];
        squad: Player[];
        articles: EditorialArticle[];
      }>
    >(`/api/teams/${encodeURIComponent(teamId)}`, signal);
  },

  getPlayer(playerId: string, signal?: AbortSignal) {
    return fetchApiJson<
      DataEnvelope<{
        player: Player;
        team: Team | null;
        articles: EditorialArticle[];
      }>
    >(`/api/players/${encodeURIComponent(playerId)}`, signal);
  },

  getNews(params: { sport?: SportId; competitionId?: string; teamId?: string } = {}, signal?: AbortSignal) {
    return fetchApiJson<DataEnvelope<EditorialArticle[]>>(
      `/api/news${toQueryString(params)}`,
      signal
    );
  },

  getAnalytics(signal?: AbortSignal) {
    return fetchApiJson<DataEnvelope<AnalyticsOverview>>('/api/analytics', signal);
  },

  search(query: string, signal?: AbortSignal) {
    return fetchApiJson<DataEnvelope<SearchResults>>(
      `/api/search${toQueryString({ q: query })}`,
      signal
    );
  },
};
