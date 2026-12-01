import {
  buildMatchDetails,
  DEMO_ANALYTICS,
  DEMO_ARTICLES,
  DEMO_COMPETITIONS,
  DEMO_MATCHES,
  DEMO_PLAYERS,
  DEMO_SPORTS,
  DEMO_STANDINGS,
  DEMO_TEAMS,
} from '../demoData';
import type { MatchesFilter, NewsFilter, SportsDataProvider } from './interface';
import type { SportId } from '../../../src/types/sports';

export class DemoSportsProvider implements SportsDataProvider {
  readonly id = 'demo';
  readonly name = 'Meridian Demo Dataset';
  readonly isDemo = true;
  readonly supportedSports: SportId[] = [
    'football',
    'basketball',
    'tennis',
    'cricket',
    'rugby',
    'american-football',
  ];

  isConfigured(): boolean {
    return true;
  }

  async getSports() {
    return DEMO_SPORTS;
  }

  async getCompetitions(sport?: SportId) {
    if (!sport) return DEMO_COMPETITIONS;
    return DEMO_COMPETITIONS.filter((c) => c.sportId === sport);
  }

  async getMatches(filter: MatchesFilter) {
    return DEMO_MATCHES.filter((match) => {
      if (filter.sport && match.sportId !== filter.sport) return false;
      if (filter.competitionId && match.competitionId !== filter.competitionId) return false;
      if (filter.teamId && match.home.id !== filter.teamId && match.away.id !== filter.teamId) return false;

      if (filter.status && filter.status !== 'all') {
        if (filter.status === 'live' && match.status !== 'live' && match.status !== 'halftime') return false;
        if (filter.status === 'upcoming' && match.status !== 'upcoming') return false;
        if (filter.status === 'completed' && match.status !== 'completed') return false;
        if (
          filter.status === 'disrupted' &&
          match.status !== 'delayed' &&
          match.status !== 'postponed' &&
          match.status !== 'cancelled'
        ) {
          return false;
        }
      }

      if (filter.date) {
        const matchDate = match.kickoffUtc.slice(0, 10);
        if (matchDate !== filter.date) return false;
      }

      if (filter.q) {
        const needle = filter.q.toLowerCase();
        const haystack = `${match.home.name} ${match.away.name} ${match.competitionName} ${match.venue}`.toLowerCase();
        if (!haystack.includes(needle)) return false;
      }

      return true;
    }).sort((a, b) => {
      const rank = (s: string) => (s === 'live' || s === 'halftime' ? 0 : s === 'upcoming' ? 1 : s === 'delayed' ? 2 : 3);
      const diff = rank(a.status) - rank(b.status);
      if (diff !== 0) return diff;
      return new Date(a.kickoffUtc).getTime() - new Date(b.kickoffUtc).getTime();
    });
  }

  async getMatchDetails(matchId: string) {
    const match = DEMO_MATCHES.find((m) => m.id === matchId);
    if (!match) return null;
    return buildMatchDetails(match);
  }

  async getStandings(competitionId: string, season?: string) {
    const data = DEMO_STANDINGS[competitionId];
    if (!data) return null;
    if (season && season !== data.season) {
      return {
        ...data,
        season,
      };
    }
    return data;
  }

  async getTeam(teamId: string) {
    const team = DEMO_TEAMS.find((t) => t.id === teamId);
    if (!team) return null;

    const teamMatches = DEMO_MATCHES.filter((m) => m.home.id === teamId || m.away.id === teamId);
    const fixtures = teamMatches.filter((m) => m.status === 'upcoming' || m.status === 'live' || m.status === 'delayed');
    const results = teamMatches.filter((m) => m.status === 'completed');
    const squad = DEMO_PLAYERS.filter((p) => p.teamId === teamId);
    const articles = DEMO_ARTICLES.filter((a) => a.teamIds?.includes(teamId) || a.sportId === team.sportId);

    return { team, fixtures, results, squad, articles };
  }

  async getPlayer(playerId: string) {
    const player = DEMO_PLAYERS.find((p) => p.id === playerId);
    if (!player) return null;
    const team = DEMO_TEAMS.find((t) => t.id === player.teamId) ?? null;
    const articles = DEMO_ARTICLES.filter((a) => a.playerIds?.includes(playerId) || a.sportId === player.sportId);
    return { player, team, articles };
  }

  async getNews(filter: NewsFilter) {
    return DEMO_ARTICLES.filter((art) => {
      if (filter.sport && art.sportId !== filter.sport) return false;
      if (filter.competitionId && art.competitionId !== filter.competitionId) return false;
      if (filter.teamId && !art.teamIds?.includes(filter.teamId)) return false;
      return true;
    });
  }

  async getAnalytics() {
    return DEMO_ANALYTICS;
  }

  async search(query: string) {
    const needle = query.trim().toLowerCase();
    const teams = DEMO_TEAMS.filter((t) => `${t.name} ${t.code} ${t.city}`.toLowerCase().includes(needle));
    const players = DEMO_PLAYERS.filter((p) => `${p.name} ${p.teamName} ${p.position}`.toLowerCase().includes(needle));
    const competitions = DEMO_COMPETITIONS.filter((c) => `${c.name} ${c.shortName} ${c.country}`.toLowerCase().includes(needle));
    const matches = DEMO_MATCHES.filter((m) =>
      `${m.home.name} ${m.away.name} ${m.competitionName}`.toLowerCase().includes(needle)
    );
    const articles = DEMO_ARTICLES.filter((a) => `${a.title} ${a.summary}`.toLowerCase().includes(needle));

    return {
      query,
      teams,
      players,
      competitions,
      matches,
      articles,
    };
  }
}
