import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, BarChart3, Bookmark, Calendar, Trophy } from 'lucide-react';
import { sportsApiClient } from '../../services/api/sportsApiClient';
import { getAdaptivePollingIntervalMs, useRealtimeStatus } from '../../services/realtime/liveUpdateManager';
import { usePreferencesStore } from '../../stores/usePreferencesStore';
import { useDocumentHead } from '../../hooks/useDocumentHead';
import { MatchCard } from '../../components/data-display/MatchCard';
import { DataModeBanner, EmptyState, ErrorState, LoadingSkeleton } from '../../components/feedback/StateViews';
import { TeamCrest } from '../../components/ui/TeamCrest';
import { formatLocalDate } from '../../utils/dateTime';

export default function HomePage() {
  useDocumentHead(
    'Meridian Sport — Global Sports Intelligence Platform',
    'Multi-sport scoreboards, live match centers, league standings, player profiles, and analytical intelligence.'
  );

  const timezone = usePreferencesStore((s) => s.timezone);
  const followedTeams = usePreferencesStore((s) => s.followedTeams);
  const savedMatches = usePreferencesStore((s) => s.savedMatches);

  const matchesQuery = useQuery({
    queryKey: ['matches', 'home'],
    queryFn: ({ signal }) => sportsApiClient.getMatches({}, signal),
  });

  const liveMatches = useMemo(
    () => (matchesQuery.data?.data ?? []).filter((m) => m.status === 'live' || m.status === 'halftime'),
    [matchesQuery.data]
  );

  const realtime = useRealtimeStatus(matchesQuery.data?.meta.fetchedAt, matchesQuery.isError);
  const refetchInterval = getAdaptivePollingIntervalMs({
    hasLiveMatches: liveMatches.length > 0,
    isDocumentVisible: realtime.isDocumentVisible,
    isOnline: realtime.isOnline,
    consecutiveErrors: realtime.consecutiveErrors,
  });

  useQuery({
    queryKey: ['matches', 'home-poll'],
    queryFn: ({ signal }) => sportsApiClient.getMatches({}, signal),
    enabled: false,
    refetchInterval,
  });

  const competitionsQuery = useQuery({
    queryKey: ['competitions', 'all'],
    queryFn: ({ signal }) => sportsApiClient.getCompetitions(undefined, signal),
  });

  const standingsQuery = useQuery({
    queryKey: ['standings', 'premier-league'],
    queryFn: ({ signal }) => sportsApiClient.getStandings('premier-league', undefined, signal),
  });

  const newsQuery = useQuery({
    queryKey: ['news', 'home'],
    queryFn: ({ signal }) => sportsApiClient.getNews({}, signal),
  });

  const allMatches = matchesQuery.data?.data ?? [];
  const upcomingMatches = useMemo(
    () => allMatches.filter((m) => m.status === 'upcoming' || m.status === 'delayed').slice(0, 4),
    [allMatches]
  );
  const recentResults = useMemo(
    () => allMatches.filter((m) => m.status === 'completed').slice(0, 4),
    [allMatches]
  );
  const watchlistMatches = useMemo(
    () =>
      allMatches.filter(
        (m) =>
          savedMatches.includes(m.id) ||
          followedTeams.includes(m.home.id) ||
          followedTeams.includes(m.away.id)
      ),
    [allMatches, savedMatches, followedTeams]
  );

  const mode = matchesQuery.data?.meta.mode ?? 'demo';
  const leadArticle = newsQuery.data?.data[0];

  return (
    <div className="space-y-8">
      {matchesQuery.data && (
        <DataModeBanner
          mode={matchesQuery.data.meta.mode}
          provider={matchesQuery.data.meta.provider}
          fallbackReason={matchesQuery.data.meta.fallbackReason}
          fetchedAt={matchesQuery.data.meta.fetchedAt}
          isStale={realtime.isStale}
          onRefresh={() => void matchesQuery.refetch()}
          isRefreshing={matchesQuery.isFetching}
        />
      )}

      {/* Editorial Hero Split */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-7 relative rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-900 min-h-[280px] flex flex-col justify-end">
          <img
            src="/src/assets/images/editorial_tactical_pitch_1796149129773.jpg"
            alt="Floodlit football stadium pitch at twilight"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/95 via-slate-950/60 to-slate-950/20" />
          <div className="relative p-6 sm:p-8 space-y-3">
            <p className="text-xs font-medium text-blue-300">
              Global Sports Intelligence · {liveMatches.length > 0 ? `${liveMatches.length} active fixtures tracked` : 'Multi-sport schedule'}
            </p>
            <h1 className="font-display text-2xl sm:text-4xl font-bold tracking-tight text-white max-w-xl text-balance">
              Live coverage, structured standings, and match intelligence across six sports.
            </h1>
            <p className="text-sm text-slate-200 max-w-xl leading-relaxed">
              Follow real-time or clearly labelled demonstration scoreboards, inspect tactical lineups, compare team form, and explore analytical trends without forced sign-in.
            </p>
            <div className="pt-2 flex flex-wrap items-center gap-3">
              <Link
                to="/scores"
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg bg-blue-600 text-white hover:bg-blue-500 transition-colors"
              >
                Open Scores Center
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/analytics"
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg border border-white/25 text-white hover:bg-white/10 transition-colors"
              >
                <BarChart3 className="w-4 h-4" />
                Analytics Lab
              </Link>
            </div>
          </div>
        </div>

        {/* Lead Story / Watchlist Summary Panel */}
        <div className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11161F] p-6 flex flex-col justify-between gap-5">
          {leadArticle ? (
            <div className="space-y-2.5">
              <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                <span className="font-semibold text-blue-600 dark:text-blue-400">Featured Analysis</span>
                <span aria-hidden="true">·</span>
                <span>{leadArticle.competitionName}</span>
                <span aria-hidden="true">·</span>
                <span>{leadArticle.readTimeMinutes} min read</span>
              </div>
              <Link to={`/news/${leadArticle.id}`} className="block group">
                <h2 className="font-display text-xl font-semibold text-slate-900 dark:text-white group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors text-balance">
                  {leadArticle.title}
                </h2>
              </Link>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                {leadArticle.summary}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                By {leadArticle.author} · {formatLocalDate(leadArticle.publishedAt, timezone)}
              </p>
            </div>
          ) : (
            <LoadingSkeleton rows={2} />
          )}

          <div className="pt-4 border-t border-slate-200 dark:border-slate-800">
            <div className="flex items-center justify-between mb-3">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-900 dark:text-slate-100">
                <Bookmark className="w-3.5 h-3.5 text-blue-500" />
                Your Watchlist ({watchlistMatches.length})
              </span>
              <Link to="/favorites" className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline">
                Manage watchlist
              </Link>
            </div>
            {watchlistMatches.length > 0 ? (
              <div className="space-y-2">
                {watchlistMatches.slice(0, 2).map((m) => (
                  <Link
                    key={m.id}
                    to={`/matches/${m.id}`}
                    className="flex items-center justify-between gap-3 px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900/60 hover:bg-slate-100 dark:hover:bg-slate-800/80 transition-colors text-xs"
                  >
                    <span className="font-medium text-slate-900 dark:text-slate-100 truncate">
                      {m.home.shortName} vs {m.away.shortName}
                    </span>
                    <span className="font-mono tabular-nums text-slate-600 dark:text-slate-300 shrink-0">
                      {m.home.score !== null && m.away.score !== null
                        ? `${m.home.score} – ${m.away.score}`
                        : m.statusDetail}
                    </span>
                  </Link>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Star matches or follow teams to track them here.
              </p>
            )}
          </div>
        </div>
      </section>

      {/* Active / Featured Matches */}
      <section aria-labelledby="active-matches-heading" className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 id="active-matches-heading" className="font-display text-xl font-semibold text-slate-900 dark:text-white">
              {liveMatches.length > 0
                ? mode === 'live'
                  ? `Live Matches (${liveMatches.length})`
                  : `In-Progress Sample Matches (${liveMatches.length})`
                : 'Featured Fixtures & Recent Results'}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Click any fixture to open its dedicated match center, statistics, and timeline.
            </p>
          </div>
          <Link
            to="/scores"
            className="text-sm font-medium text-blue-600 dark:text-blue-400 hover:underline whitespace-nowrap shrink-0"
          >
            All scores →
          </Link>
        </div>

        {matchesQuery.isLoading ? (
          <LoadingSkeleton rows={3} />
        ) : matchesQuery.isError ? (
          <ErrorState
            message={matchesQuery.error instanceof Error ? matchesQuery.error.message : 'Unable to load matches.'}
            onRetry={() => void matchesQuery.refetch()}
          />
        ) : (liveMatches.length > 0 ? liveMatches : allMatches.slice(0, 4)).length === 0 ? (
          <EmptyState
            title="No matches scheduled right now"
            description="Check the full fixtures calendar for upcoming competitions."
            actionLabel="Browse Fixtures"
            onAction={() => {}}
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {(liveMatches.length > 0 ? liveMatches : allMatches.slice(0, 4)).map((match) => (
              <MatchCard key={match.id} match={match} dataMode={mode} />
            ))}
          </div>
        )}
      </section>

      {/* Standings Snapshot + Upcoming Fixtures */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Standings Snapshot */}
        <div className="lg:col-span-7 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11161F] overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Trophy className="w-4 h-4 text-blue-500" />
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                Premier League Standings
              </h2>
            </div>
            <Link to="/standings" className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline">
              Full tables →
            </Link>
          </div>

          {standingsQuery.isLoading ? (
            <div className="p-5">
              <LoadingSkeleton rows={4} />
            </div>
          ) : standingsQuery.data?.data ? (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                  <tr>
                    <th className="py-2.5 pl-5 pr-2 text-left font-medium w-10">#</th>
                    <th className="py-2.5 px-2 text-left font-medium">Club</th>
                    <th className="py-2.5 px-2 text-right font-mono font-medium">P</th>
                    <th className="py-2.5 px-2 text-right font-mono font-medium">W</th>
                    <th className="py-2.5 px-2 text-right font-mono font-medium">GD</th>
                    <th className="py-2.5 pl-2 pr-5 text-right font-mono font-medium">Pts</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                  {standingsQuery.data.data.table.map((row) => (
                    <tr key={row.teamId} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors">
                      <td className="py-2.5 pl-5 pr-2 font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                        {row.position}
                      </td>
                      <td className="py-2.5 px-2">
                        <Link
                          to={`/teams/${row.teamId}`}
                          className="inline-flex items-center gap-2.5 font-medium text-slate-900 dark:text-slate-100 hover:text-blue-600 dark:hover:text-blue-400"
                        >
                          <TeamCrest code={row.teamCode} primaryColor={row.primaryColor} size="sm" />
                          <span>{row.teamName}</span>
                        </Link>
                      </td>
                      <td className="py-2.5 px-2 text-right font-mono text-xs tabular-nums text-slate-600 dark:text-slate-300">
                        {row.played}
                      </td>
                      <td className="py-2.5 px-2 text-right font-mono text-xs tabular-nums text-slate-600 dark:text-slate-300">
                        {row.won}
                      </td>
                      <td className="py-2.5 px-2 text-right font-mono text-xs tabular-nums text-slate-600 dark:text-slate-300">
                        {row.goalDifference > 0 ? `+${row.goalDifference}` : row.goalDifference}
                      </td>
                      <td className="py-2.5 pl-2 pr-5 text-right font-mono font-semibold tabular-nums text-slate-900 dark:text-white">
                        {row.points}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : null}
        </div>

        {/* Upcoming & Recent Schedule */}
        <div className="lg:col-span-5 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-blue-500" />
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                Upcoming &amp; Recent Fixtures
              </h2>
            </div>
            <Link to="/fixtures" className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline">
              Schedule →
            </Link>
          </div>

          <div className="space-y-3">
            {[...upcomingMatches.slice(0, 2), ...recentResults.slice(0, 1)].map((match) => (
              <MatchCard key={match.id} match={match} dataMode={mode} compact />
            ))}
          </div>
        </div>
      </section>

      {/* Trending Competitions & Latest Editorial */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
              Competitions Directory
            </h2>
            <Link to="/competitions" className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline">
              Explore all →
            </Link>
          </div>
          <div className="divide-y divide-slate-200 dark:divide-slate-800 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11161F]">
            {(competitionsQuery.data?.data ?? []).slice(0, 5).map((comp) => (
              <Link
                key={comp.id}
                to={`/competitions/${comp.id}`}
                className="flex items-center justify-between gap-4 px-4 py-3 hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                    {comp.name}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                    {comp.country} · {comp.currentStage}
                  </p>
                </div>
                <span className="text-xs font-mono text-slate-500 dark:text-slate-400 shrink-0">
                  {comp.season}
                </span>
              </Link>
            ))}
          </div>
        </div>

        <div className="lg:col-span-7 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
              Editorial &amp; Match Reports
            </h2>
            <Link to="/news" className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline">
              All stories →
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {(newsQuery.data?.data ?? []).slice(1, 3).map((article) => (
              <Link
                key={article.id}
                to={`/news/${article.id}`}
                className="group rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11161F] overflow-hidden flex flex-col"
              >
                {article.imageUrl && (
                  <div className="aspect-[4/3] w-full overflow-hidden bg-slate-200 dark:bg-slate-800">
                    <img
                      src={article.imageUrl}
                      alt={article.imageAlt}
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-200"
                    />
                  </div>
                )}
                <div className="p-4 flex-1 flex flex-col justify-between gap-2">
                  <div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {article.competitionName ?? article.sportId} · {article.readTimeMinutes} min read
                    </p>
                    <h3 className="mt-1 font-display text-base font-semibold text-slate-900 dark:text-white group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors line-clamp-2">
                      {article.title}
                    </h3>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{article.sourceName}</p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
