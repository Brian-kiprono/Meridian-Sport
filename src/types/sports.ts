export type SportId =
  | 'football'
  | 'basketball'
  | 'tennis'
  | 'cricket'
  | 'rugby'
  | 'american-football';

export type DataMode = 'demo' | 'live' | 'fallback';

export type MatchStatus =
  | 'live'
  | 'halftime'
  | 'upcoming'
  | 'completed'
  | 'delayed'
  | 'postponed'
  | 'cancelled';

export type CompetitionFormat = 'league' | 'knockout' | 'group-knockout' | 'series';

export interface DataEnvelope<T> {
  data: T;
  meta: {
    mode: DataMode;
    provider: string;
    configuredMode: 'demo' | 'live';
    fallbackReason?: string;
    fetchedAt: string;
    cacheHit: boolean;
    refreshIntervalMs: number;
  };
}

export interface SportInfo {
  id: SportId;
  name: string;
  shortName: string;
  description: string;
  activeCompetitions: number;
  supportsLineups: boolean;
  supportsExpectedGoals: boolean;
}

export interface Competition {
  id: string;
  sportId: SportId;
  name: string;
  shortName: string;
  country: string;
  region: string;
  season: string;
  availableSeasons: string[];
  format: CompetitionFormat;
  primaryColor: string;
  tier: number;
  description: string;
  currentStage: string;
}

export interface Team {
  id: string;
  sportId: SportId;
  name: string;
  shortName: string;
  code: string;
  country: string;
  city: string;
  competitionId: string;
  venue: string;
  venueCapacity?: number;
  foundedYear?: number;
  coach?: string;
  primaryColor: string;
  secondaryColor: string;
  recentForm: Array<'W' | 'D' | 'L'>;
  currentPosition?: number;
  summaryStats: {
    played: number;
    wins: number;
    draws: number;
    losses: number;
    scored: number;
    conceded: number;
    cleanSheets?: number;
    winPct: number;
    homeRecord: string;
    awayRecord: string;
  };
}

export interface PlayerSeasonStat {
  season: string;
  competition: string;
  appearances: number;
  minutesOrInnings: number;
  primaryMetric: number; // Goals (FB), PPG (BB), Titles/Wins (TN), Runs (CR)
  secondaryMetric: number; // Assists (FB), RPG (BB), Aces% (TN), Wickets (CR)
  tertiaryMetric: number; // Rating (FB), APG (BB), 1stServe% (TN), StrikeRate (CR)
  efficiencyPct?: number;
}

export interface Player {
  id: string;
  sportId: SportId;
  name: string;
  shortName: string;
  nationality: string;
  countryCode: string;
  age: number;
  position: string;
  teamId: string;
  teamName: string;
  jerseyNumber?: number;
  height?: string;
  preferredFootOrHand?: string;
  bio: string;
  currentSeasonStats: Record<string, string | number>;
  seasonHistory: PlayerSeasonStat[];
  radarMetrics?: Array<{ metric: string; value: number; fullMark: number }>;
}

export interface MatchParticipant {
  id: string;
  name: string;
  shortName: string;
  code: string;
  primaryColor: string;
  secondaryColor: string;
  score: number | null;
  rankingOrSeed?: string;
}

export interface FootballMatchMeta {
  minute?: number;
  addedTime?: number;
  halfTimeScore?: { home: number; away: number };
  xg?: { home: number; away: number };
}

export interface BasketballMatchMeta {
  quarter?: string;
  clock?: string;
  periods: Array<{ label: string; home: number; away: number }>;
}

export interface TennisMatchMeta {
  surface: string;
  bestOf: 3 | 5;
  sets: Array<{ home: number; away: number; tiebreak?: string }>;
  currentGame?: { home: string; away: string };
  serving?: 'home' | 'away';
}

export interface CricketMatchMeta {
  format: string;
  innings: Array<{
    teamId: string;
    teamCode: string;
    label: string;
    runs: number;
    wickets: number;
    overs: string;
    runRate: number;
  }>;
  statusNote?: string;
}

export interface PeriodMatchMeta {
  period?: string;
  clock?: string;
  periods: Array<{ label: string; home: number; away: number }>;
}

export interface Match {
  id: string;
  sportId: SportId;
  competitionId: string;
  competitionName: string;
  round: string;
  status: MatchStatus;
  statusDetail: string;
  kickoffUtc: string; // ISO 8601 UTC timestamp
  venue: string;
  referee?: string;
  attendance?: number;
  home: MatchParticipant;
  away: MatchParticipant;
  featured?: boolean;
  footballMeta?: FootballMatchMeta;
  basketballMeta?: BasketballMatchMeta;
  tennisMeta?: TennisMatchMeta;
  cricketMeta?: CricketMatchMeta;
  periodMeta?: PeriodMatchMeta;
  keyHighlights?: string[];
}

export interface MatchEvent {
  id: string;
  minuteLabel: string;
  sortOrder: number;
  type:
    | 'goal'
    | 'own-goal'
    | 'penalty-goal'
    | 'yellow-card'
    | 'red-card'
    | 'substitution'
    | 'var'
    | 'period'
    | 'point-run'
    | 'wicket'
    | 'break-point'
    | 'try';
  teamSide: 'home' | 'away' | 'neutral';
  playerId?: string;
  playerName: string;
  assistPlayerName?: string;
  detail: string;
}

export interface MatchStatComparison {
  key: string;
  label: string;
  homeValue: number | string;
  awayValue: number | string;
  homePct?: number;
  awayPct?: number;
  unit?: string;
}

export interface LineupPlayer {
  playerId?: string;
  name: string;
  number: number;
  position: string;
  rating?: number;
  isCaptain?: boolean;
  substitutedMinute?: number;
  x: number; // 0..100 horizontal pitch percent
  y: number; // 0..100 vertical pitch percent (0 = own goal, 100 = opponent goal)
}

export interface TeamLineup {
  teamId: string;
  teamName: string;
  formation: string;
  coach?: string;
  starters: LineupPlayer[];
  substitutes: Array<{
    playerId?: string;
    name: string;
    number: number;
    position: string;
    enteredMinute?: number;
    rating?: number;
  }>;
}

export interface MatchDetails {
  match: Match;
  events: MatchEvent[];
  commentary: Array<{
    id: string;
    minuteLabel: string;
    text: string;
    isKeyMoment?: boolean;
  }>;
  statistics: MatchStatComparison[];
  statisticsUnavailableReason?: string;
  lineups?: {
    home: TeamLineup;
    away: TeamLineup;
  };
  lineupsUnavailableReason?: string;
  headToHead: {
    totalPlayed: number;
    homeWins: number;
    draws: number;
    awayWins: number;
    recentMeetings: Array<{
      id: string;
      dateUtc: string;
      competition: string;
      homeCode: string;
      awayCode: string;
      homeScore: number;
      awayScore: number;
    }>;
  };
  relatedArticles: EditorialArticle[];
}

export interface StandingRow {
  position: number;
  teamId: string;
  teamName: string;
  teamCode: string;
  primaryColor: string;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  goalsFor: number;
  goalsAgainst: number;
  goalDifference: number;
  points: number;
  winPct?: number;
  bonusPoints?: number;
  netRunRate?: string;
  form: Array<'W' | 'D' | 'L'>;
  qualificationZone?: 'champions-league' | 'europa' | 'playoffs' | 'relegation' | null;
  qualificationLabel?: string;
}

export interface KnockoutTie {
  id: string;
  roundName: string;
  matchId?: string;
  homeName: string;
  homeCode: string;
  homeScore?: string;
  awayName: string;
  awayCode: string;
  awayScore?: string;
  winnerSide?: 'home' | 'away';
  status: MatchStatus;
  scheduledUtc: string;
}

export interface StandingsData {
  competition: Competition;
  season: string;
  updatedAt: string;
  table: StandingRow[];
  knockoutRounds?: Array<{
    roundName: string;
    ties: KnockoutTie[];
  }>;
}

export interface EditorialArticle {
  id: string;
  slug: string;
  title: string;
  summary: string;
  bodyParagraphs: string[];
  sportId: SportId;
  competitionId?: string;
  competitionName?: string;
  teamIds?: string[];
  playerIds?: string[];
  author: string;
  sourceName: string;
  originalUrl?: string;
  publishedAt: string;
  readTimeMinutes: number;
  imageUrl?: string;
  imageAlt: string;
  featured?: boolean;
}

export interface AnalyticsOverview {
  sourceLabel: string;
  periodLabel: string;
  methodologyNote: string;
  teamScoringTrends: Array<{
    matchweek: string;
    arsenal: number;
    manCity: number;
    liverpool: number;
    realMadrid: number;
  }>;
  homeAwaySplit: Array<{
    teamCode: string;
    teamName: string;
    homeWinPct: number;
    awayWinPct: number;
    homeGoalsPerGame: number;
    awayGoalsPerGame: number;
  }>;
  possessionVsShots: Array<{
    teamCode: string;
    teamName: string;
    possessionPct: number;
    shotsPerGame: number;
    goalsPerGame: number;
  }>;
}

export interface SearchResults {
  query: string;
  teams: Team[];
  players: Player[];
  competitions: Competition[];
  matches: Match[];
  articles: EditorialArticle[];
}

export interface ProviderHealthStatus {
  configuredMode: 'demo' | 'live';
  activeMode: DataMode;
  activeProvider: string;
  fallbackActive: boolean;
  fallbackReason?: string;
  providers: Array<{
    id: string;
    name: string;
    configured: boolean;
    supportedSports: SportId[];
    notes: string;
  }>;
}
