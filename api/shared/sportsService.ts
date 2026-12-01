import type { DataEnvelope, DataMode, ProviderHealthStatus, SportId } from '../../src/types/sports';
import { sharedCache } from './cache';
import { ApiSportsProvider } from './providers/apiSportsProvider';
import { DemoSportsProvider } from './providers/demoProvider';
import { FootballDataOrgProvider } from './providers/footballDataProvider';
import type { MatchesFilter, NewsFilter, SportsDataProvider } from './providers/interface';
import { TheSportsDbProvider } from './providers/theSportsDbProvider';

const demoProvider = new DemoSportsProvider();
const footballDataProvider = new FootballDataOrgProvider();
const apiSportsProvider = new ApiSportsProvider();
const theSportsDbProvider = new TheSportsDbProvider();

const liveProviders: SportsDataProvider[] = [
  footballDataProvider,
  apiSportsProvider,
  theSportsDbProvider,
];

function getConfiguredMode(): 'demo' | 'live' {
  const raw = (process.env.SPORTS_DATA_MODE ?? 'demo').trim().toLowerCase();
  return raw === 'live' ? 'live' : 'demo';
}

function selectActiveProvider(sport?: SportId): {
  provider: SportsDataProvider;
  mode: DataMode;
  configuredMode: 'demo' | 'live';
  fallbackReason?: string;
} {
  const configuredMode = getConfiguredMode();

  if (configuredMode === 'demo') {
    return {
      provider: demoProvider,
      mode: 'demo',
      configuredMode,
    };
  }

  const configuredLive = liveProviders.filter(
    (p) => p.isConfigured() && (!sport || p.supportedSports.includes(sport))
  );

  if (configuredLive.length === 0) {
    return {
      provider: demoProvider,
      mode: 'fallback',
      configuredMode,
      fallbackReason:
        'SPORTS_DATA_MODE is set to live, but no valid external sports API credentials are configured on the server. Serving clearly labelled demo fallback.',
    };
  }

  const preferredId = (process.env.PRIMARY_SPORTS_PROVIDER ?? '').trim().toLowerCase();
  const matchedPreferred = configuredLive.find((p) => p.id === preferredId);

  return {
    provider: matchedPreferred ?? configuredLive[0],
    mode: 'live',
    configuredMode,
  };
}

async function executeWithEnvelope<T>(
  cacheKey: string,
  ttlMs: number,
  refreshIntervalMs: number,
  sport: SportId | undefined,
  fn: (provider: SportsDataProvider) => Promise<T>
): Promise<DataEnvelope<T>> {
  const selection = selectActiveProvider(sport);

  try {
    const { data, cacheHit } = await sharedCache.dedupe(
      `${selection.provider.id}:${cacheKey}`,
      ttlMs,
      () => fn(selection.provider)
    );

    return {
      data,
      meta: {
        mode: selection.mode,
        provider: selection.provider.name,
        configuredMode: selection.configuredMode,
        fallbackReason: selection.fallbackReason,
        fetchedAt: new Date().toISOString(),
        cacheHit,
        refreshIntervalMs,
      },
    };
  } catch (err) {
    if (selection.provider.id !== 'demo') {
      const fallbackData = await fn(demoProvider);
      return {
        data: fallbackData,
        meta: {
          mode: 'fallback',
          provider: demoProvider.name,
          configuredMode: selection.configuredMode,
          fallbackReason:
            err instanceof Error
              ? `Live provider unavailable (${err.message}). Serving labelled demo fallback.`
              : 'Live provider unavailable. Serving labelled demo fallback.',
          fetchedAt: new Date().toISOString(),
          cacheHit: false,
          refreshIntervalMs: 60_000,
        },
      };
    }
    throw err;
  }
}

export const sportsService = {
  getHealth(): ProviderHealthStatus {
    const configuredMode = getConfiguredMode();
    const active = selectActiveProvider();

    return {
      configuredMode,
      activeMode: active.mode,
      activeProvider: active.provider.name,
      fallbackActive: active.mode === 'fallback',
      fallbackReason: active.fallbackReason,
      providers: [
        {
          id: demoProvider.id,
          name: demoProvider.name,
          configured: true,
          supportedSports: demoProvider.supportedSports,
          notes: 'Built-in internally consistent sample dataset. Clearly labelled as demo data.',
        },
        {
          id: footballDataProvider.id,
          name: footballDataProvider.name,
          configured: footballDataProvider.isConfigured(),
          supportedSports: footballDataProvider.supportedSports,
          notes: 'Server-side FOOTBALL_DATA_API_KEY required.',
        },
        {
          id: apiSportsProvider.id,
          name: apiSportsProvider.name,
          configured: apiSportsProvider.isConfigured(),
          supportedSports: apiSportsProvider.supportedSports,
          notes: 'Server-side API_SPORTS_KEY required.',
        },
        {
          id: theSportsDbProvider.id,
          name: theSportsDbProvider.name,
          configured: theSportsDbProvider.isConfigured(),
          supportedSports: theSportsDbProvider.supportedSports,
          notes: 'Server-side THESPORTSDB_API_KEY required.',
        },
      ],
    };
  },

  getSports() {
    return executeWithEnvelope('sports', 300_000, 300_000, undefined, (p) => p.getSports());
  },

  getCompetitions(sport?: SportId) {
    return executeWithEnvelope(`competitions:${sport ?? 'all'}`, 300_000, 300_000, sport, (p) =>
      p.getCompetitions(sport)
    );
  },

  getMatches(filter: MatchesFilter) {
    const isLiveFilter = filter.status === 'live';
    const ttl = isLiveFilter ? 20_000 : 45_000;
    const key = `matches:${JSON.stringify(filter)}`;
    return executeWithEnvelope(key, ttl, isLiveFilter ? 20_000 : 60_000, filter.sport, (p) =>
      p.getMatches(filter)
    );
  },

  getMatchDetails(matchId: string) {
    return executeWithEnvelope(`match:${matchId}`, 20_000, 20_000, undefined, (p) =>
      p.getMatchDetails(matchId)
    );
  },

  getStandings(competitionId: string, season?: string) {
    return executeWithEnvelope(
      `standings:${competitionId}:${season ?? 'current'}`,
      120_000,
      120_000,
      undefined,
      (p) => p.getStandings(competitionId, season)
    );
  },

  getTeam(teamId: string) {
    return executeWithEnvelope(`team:${teamId}`, 120_000, 120_000, undefined, (p) => p.getTeam(teamId));
  },

  getPlayer(playerId: string) {
    return executeWithEnvelope(`player:${playerId}`, 120_000, 120_000, undefined, (p) =>
      p.getPlayer(playerId)
    );
  },

  getNews(filter: NewsFilter) {
    return executeWithEnvelope(`news:${JSON.stringify(filter)}`, 120_000, 180_000, filter.sport, (p) =>
      p.getNews(filter)
    );
  },

  getAnalytics() {
    return executeWithEnvelope('analytics', 180_000, 300_000, undefined, (p) => p.getAnalytics());
  },

  search(query: string) {
    return executeWithEnvelope(`search:${query.toLowerCase()}`, 60_000, 60_000, undefined, (p) =>
      p.search(query)
    );
  },
};
