import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowUpDown, Calendar } from 'lucide-react';
import { sportsApiClient } from '../../services/api/sportsApiClient';
import { usePreferencesStore } from '../../stores/usePreferencesStore';
import { useDocumentHead } from '../../hooks/useDocumentHead';
import { DataModeBanner, EmptyState, ErrorState, LoadingSkeleton } from '../../components/feedback/StateViews';
import { MatchStatusLabel } from '../../components/data-display/MatchCard';
import { TeamCrest } from '../../components/ui/TeamCrest';
import { formatLocalDate, formatLocalTime, formatUtcReference } from '../../utils/dateTime';
import type { SportId } from '../../types/sports';

export default function FixturesPage() {
  useDocumentHead('Fixtures & Results', 'Upcoming schedule and completed sports results converted to your local timezone.');

  const timezone = usePreferencesStore((s) => s.timezone);
  const [sportFilter, setSportFilter] = useState<'all' | SportId>('all');
  const [viewType, setViewType] = useState<'all' | 'upcoming' | 'completed'>('all');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');

  const matchesQuery = useQuery({
    queryKey: ['fixtures', sportFilter, viewType],
    queryFn: ({ signal }) =>
      sportsApiClient.getMatches(
        {
          sport: sportFilter === 'all' ? undefined : sportFilter,
          status: viewType,
        },
        signal
      ),
  });

  const sortedMatches = useMemo(() => {
    const list = [...(matchesQuery.data?.data ?? [])];
    list.sort((a, b) => {
      const diff = new Date(a.kickoffUtc).getTime() - new Date(b.kickoffUtc).getTime();
      return sortOrder === 'asc' ? diff : -diff;
    });
    return list;
  }, [matchesQuery.data, sortOrder]);

  const mode = matchesQuery.data?.meta.mode ?? 'demo';

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
            Fixtures &amp; Results
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Schedule converted to your configured timezone with original UTC source reference preserved.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setSortOrder((s) => (s === 'asc' ? 'desc' : 'asc'))}
          className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11161F] text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
        >
          <ArrowUpDown className="w-3.5 h-3.5" />
          {sortOrder === 'asc' ? 'Earliest first' : 'Latest first'}
        </button>
      </div>

      {matchesQuery.data && (
        <DataModeBanner
          mode={matchesQuery.data.meta.mode}
          provider={matchesQuery.data.meta.provider}
          fallbackReason={matchesQuery.data.meta.fallbackReason}
          fetchedAt={matchesQuery.data.meta.fetchedAt}
        />
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-200/70 dark:bg-[#11161F] border border-slate-200 dark:border-slate-800">
          {(['all', 'upcoming', 'completed'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setViewType(tab)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md capitalize transition-colors ${
                viewType === tab
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              {tab === 'all' ? 'All Fixtures' : tab}
            </button>
          ))}
        </div>

        <select
          aria-label="Filter fixtures by sport"
          value={sportFilter}
          onChange={(e) => setSportFilter(e.target.value as 'all' | SportId)}
          className="px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11161F] text-slate-800 dark:text-slate-200"
        >
          <option value="all">All Sports</option>
          <option value="football">Football</option>
          <option value="basketball">Basketball</option>
          <option value="tennis">Tennis</option>
          <option value="cricket">Cricket</option>
          <option value="rugby">Rugby</option>
          <option value="american-football">Football (US)</option>
        </select>
      </div>

      {matchesQuery.isLoading ? (
        <LoadingSkeleton rows={5} />
      ) : matchesQuery.isError ? (
        <ErrorState
          message={matchesQuery.error instanceof Error ? matchesQuery.error.message : 'Unable to load fixtures.'}
          onRetry={() => void matchesQuery.refetch()}
        />
      ) : sortedMatches.length === 0 ? (
        <EmptyState
          title="No fixtures found"
          description="Adjust your sport or schedule view filter to inspect other fixtures."
          actionLabel="Show all fixtures"
          onAction={() => {
            setSportFilter('all');
            setViewType('all');
          }}
        />
      ) : (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11161F] divide-y divide-slate-200 dark:divide-slate-800">
          {sortedMatches.map((match) => (
            <Link
              key={match.id}
              to={`/matches/${match.id}`}
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 px-5 py-4 hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
            >
              <div className="space-y-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <span className="font-medium text-slate-700 dark:text-slate-300">
                    {match.competitionName}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{match.round}</span>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1 font-mono" title={formatUtcReference(match.kickoffUtc)}>
                    <Calendar className="w-3 h-3" />
                    {formatLocalDate(match.kickoffUtc, timezone)} {formatLocalTime(match.kickoffUtc, timezone)}
                  </span>
                </div>

                <div className="flex items-center gap-3 pt-1">
                  <div className="flex items-center gap-2">
                    <TeamCrest code={match.home.code} primaryColor={match.home.primaryColor} size="sm" />
                    <span className="text-sm font-semibold text-slate-900 dark:text-white">
                      {match.home.name}
                    </span>
                  </div>
                  <span className="font-mono text-sm font-bold tabular-nums px-2 text-slate-700 dark:text-slate-200">
                    {match.home.score !== null && match.away.score !== null
                      ? `${match.home.score} – ${match.away.score}`
                      : 'vs'}
                  </span>
                  <div className="flex items-center gap-2">
                    <TeamCrest code={match.away.code} primaryColor={match.away.primaryColor} size="sm" />
                    <span className="text-sm font-semibold text-slate-900 dark:text-white">
                      {match.away.name}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0">
                <span className="text-xs text-slate-500 dark:text-slate-400 truncate max-w-[180px]">
                  {match.venue}
                </span>
                <MatchStatusLabel status={match.status} detail={match.statusDetail} dataMode={mode} />
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
