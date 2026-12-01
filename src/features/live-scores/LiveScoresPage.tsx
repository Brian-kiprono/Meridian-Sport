import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ChevronLeft, ChevronRight, Search } from 'lucide-react';
import { sportsApiClient } from '../../services/api/sportsApiClient';
import { getAdaptivePollingIntervalMs, useRealtimeStatus } from '../../services/realtime/liveUpdateManager';
import type { SportId } from '../../types/sports';
import { useDocumentHead } from '../../hooks/useDocumentHead';
import { MatchCard } from '../../components/data-display/MatchCard';
import { DataModeBanner, EmptyState, ErrorState, LoadingSkeleton } from '../../components/feedback/StateViews';
import { formatDateChipLabel, shiftIsoDate, todayYmd } from '../../utils/dateTime';

const SPORT_OPTIONS: Array<{ id: 'all' | SportId; label: string }> = [
  { id: 'all', label: 'All Sports' },
  { id: 'football', label: 'Football' },
  { id: 'basketball', label: 'Basketball' },
  { id: 'tennis', label: 'Tennis' },
  { id: 'cricket', label: 'Cricket' },
  { id: 'rugby', label: 'Rugby' },
  { id: 'american-football', label: 'Football (US)' },
];

const STATUS_OPTIONS: Array<{ id: 'all' | 'live' | 'upcoming' | 'completed' | 'disrupted'; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'live', label: 'In Progress' },
  { id: 'upcoming', label: 'Upcoming' },
  { id: 'completed', label: 'Completed' },
  { id: 'disrupted', label: 'Delayed / Postponed' },
];

export default function LiveScoresPage() {
  useDocumentHead(
    'Live Scores Center',
    'Multi-sport live scores, quarter and set trackers, match statuses, and date navigation.'
  );

  const [searchParams, setSearchParams] = useSearchParams();
  const initialSport = (searchParams.get('sport') as 'all' | SportId | null) ?? 'all';

  const [sport, setSport] = useState<'all' | SportId>(initialSport);
  const [status, setStatus] = useState<'all' | 'live' | 'upcoming' | 'completed' | 'disrupted'>('all');
  const [useDateFilter, setUseDateFilter] = useState(false);
  const [selectedDate, setSelectedDate] = useState(todayYmd());
  const [competitionId, setCompetitionId] = useState<string>('all');
  const [teamSearch, setTeamSearch] = useState('');

  useEffect(() => {
    const paramSport = searchParams.get('sport') as SportId | null;
    if (paramSport && SPORT_OPTIONS.some((o) => o.id === paramSport)) {
      setSport(paramSport);
    }
  }, [searchParams]);

  const queryFilter = useMemo(
    () => ({
      sport: sport === 'all' ? undefined : sport,
      status,
      competitionId: competitionId === 'all' ? undefined : competitionId,
      date: useDateFilter ? selectedDate : undefined,
      q: teamSearch.trim() || undefined,
    }),
    [sport, status, competitionId, useDateFilter, selectedDate, teamSearch]
  );

  const matchesQuery = useQuery({
    queryKey: ['matches', queryFilter],
    queryFn: ({ signal }) => sportsApiClient.getMatches(queryFilter, signal),
  });

  const competitionsQuery = useQuery({
    queryKey: ['competitions', sport],
    queryFn: ({ signal }) => sportsApiClient.getCompetitions(sport === 'all' ? undefined : sport, signal),
  });

  const matches = matchesQuery.data?.data ?? [];
  const hasLiveMatches = matches.some((m) => m.status === 'live' || m.status === 'halftime');
  const realtime = useRealtimeStatus(matchesQuery.data?.meta.fetchedAt, matchesQuery.isError);
  const pollMs = getAdaptivePollingIntervalMs({
    hasLiveMatches,
    isDocumentVisible: realtime.isDocumentVisible,
    isOnline: realtime.isOnline,
    consecutiveErrors: realtime.consecutiveErrors,
  });

  useQuery({
    queryKey: ['matches', 'poll', queryFilter],
    queryFn: ({ signal }) => sportsApiClient.getMatches(queryFilter, signal),
    enabled: pollMs !== false,
    refetchInterval: pollMs,
  });

  function selectSport(next: 'all' | SportId) {
    setSport(next);
    setCompetitionId('all');
    if (next === 'all') {
      searchParams.delete('sport');
    } else {
      searchParams.set('sport', next);
    }
    setSearchParams(searchParams, { replace: true });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
            Scores Center
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Sport-specific scoreboards with automatic visibility-aware refresh and local timezone kickoff times.
          </p>
        </div>

        {/* Date Selector */}
        <div className="flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11161F] p-1">
          <button
            type="button"
            onClick={() => {
              setUseDateFilter(true);
              setSelectedDate((d) => shiftIsoDate(d, -1));
            }}
            aria-label="Previous day"
            className="p-2 rounded-md text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setUseDateFilter((v) => !v)}
            className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap transition-colors ${
              useDateFilter
                ? 'bg-blue-600 text-white'
                : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            {useDateFilter ? formatDateChipLabel(selectedDate) : 'All Active Dates'}
          </button>
          <button
            type="button"
            onClick={() => {
              setUseDateFilter(true);
              setSelectedDate((d) => shiftIsoDate(d, 1));
            }}
            aria-label="Next day"
            className="p-2 rounded-md text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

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

      {/* Sport Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1" role="tablist" aria-label="Filter by sport">
        {SPORT_OPTIONS.map((opt) => {
          const active = sport === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => selectSport(opt.id)}
              className={`px-3.5 py-2 text-xs font-medium rounded-lg whitespace-nowrap shrink-0 transition-colors ${
                active
                  ? 'bg-blue-600 text-white'
                  : 'bg-white dark:bg-[#11161F] border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-700'
              }`}
            >
              {opt.label}
            </button>
          );
        })}
      </div>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-slate-200/70 dark:bg-[#11161F] border border-slate-200 dark:border-slate-800">
          {STATUS_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setStatus(opt.id)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap transition-colors ${
                status === opt.id
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            aria-label="Filter by competition"
            value={competitionId}
            onChange={(e) => setCompetitionId(e.target.value)}
            className="px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11161F] text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="all">All Competitions</option>
            {(competitionsQuery.data?.data ?? []).map((comp) => (
              <option key={comp.id} value={comp.id}>
                {comp.name}
              </option>
            ))}
          </select>

          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={teamSearch}
              onChange={(e) => setTeamSearch(e.target.value)}
              placeholder="Filter team or venue..."
              aria-label="Filter matches by team or venue"
              className="pl-8 pr-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11161F] text-slate-800 dark:text-slate-200 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>
      </div>

      {/* Matches Grid */}
      {matchesQuery.isLoading ? (
        <LoadingSkeleton rows={4} />
      ) : matchesQuery.isError ? (
        <ErrorState
          message={matchesQuery.error instanceof Error ? matchesQuery.error.message : 'Could not fetch matches.'}
          onRetry={() => void matchesQuery.refetch()}
        />
      ) : matches.length === 0 ? (
        <EmptyState
          title="No matches match your current filters"
          description="Try clearing the date restriction, selecting all sports, or broadening your team query."
          actionLabel="Reset all filters"
          onAction={() => {
            setSport('all');
            setStatus('all');
            setUseDateFilter(false);
            setCompetitionId('all');
            setTeamSearch('');
          }}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {matches.map((match) => (
            <MatchCard key={match.id} match={match} dataMode={matchesQuery.data?.meta.mode ?? 'demo'} />
          ))}
        </div>
      )}
    </div>
  );
}
