import React from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, Star, Trophy } from 'lucide-react';
import { sportsApiClient } from '../../services/api/sportsApiClient';
import { usePreferencesStore } from '../../stores/usePreferencesStore';
import { useDocumentHead } from '../../hooks/useDocumentHead';
import { DataModeBanner, ErrorState, LoadingSkeleton } from '../../components/feedback/StateViews';
import { MatchCard } from '../../components/data-display/MatchCard';
import { TeamCrest } from '../../components/ui/TeamCrest';

export default function CompetitionsPage() {
  const { id } = useParams<{ id?: string }>();
  const favoriteCompetitions = usePreferencesStore((s) => s.favoriteCompetitions);
  const toggleFavoriteCompetition = usePreferencesStore((s) => s.toggleFavoriteCompetition);

  const competitionsQuery = useQuery({
    queryKey: ['competitions', 'directory'],
    queryFn: ({ signal }) => sportsApiClient.getCompetitions(undefined, signal),
  });

  const standingsQuery = useQuery({
    queryKey: ['standings', id],
    queryFn: ({ signal }) => sportsApiClient.getStandings(id!, undefined, signal),
    enabled: Boolean(id),
  });

  const compMatchesQuery = useQuery({
    queryKey: ['matches', 'comp', id],
    queryFn: ({ signal }) => sportsApiClient.getMatches({ competitionId: id }, signal),
    enabled: Boolean(id),
  });

  const activeComp = (competitionsQuery.data?.data ?? []).find((c) => c.id === id);

  useDocumentHead(
    activeComp ? activeComp.name : 'Competitions & Tournaments',
    'League competitions, international series, and knockout tournament brackets.'
  );

  if (id) {
    if (standingsQuery.isLoading) return <LoadingSkeleton rows={5} />;
    if (standingsQuery.isError || !standingsQuery.data?.data) {
      return (
        <div className="space-y-4">
          <Link to="/competitions" className="inline-flex items-center gap-1.5 text-sm text-blue-600 dark:text-blue-400 hover:underline">
            <ArrowLeft className="w-4 h-4" />
            All Competitions
          </Link>
          <ErrorState message="Competition details could not be loaded." />
        </div>
      );
    }

    const standings = standingsQuery.data.data;
    const comp = standings.competition;
    const isFav = favoriteCompetitions.includes(comp.id);
    const mode = standingsQuery.data.meta.mode;

    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between gap-4">
          <Link to="/competitions" className="inline-flex items-center gap-1.5 text-sm text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white">
            <ArrowLeft className="w-4 h-4" />
            All Competitions
          </Link>
          <button
            type="button"
            onClick={() => toggleFavoriteCompetition(comp.id)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border ${
              isFav
                ? 'border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300'
                : 'border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200'
            }`}
          >
            <Star className={`w-3.5 h-3.5 ${isFav ? 'fill-amber-400 text-amber-400' : ''}`} />
            {isFav ? 'Favorited Competition' : 'Favorite Competition'}
          </button>
        </div>

        <DataModeBanner
          mode={standingsQuery.data.meta.mode}
          provider={standingsQuery.data.meta.provider}
          fallbackReason={standingsQuery.data.meta.fallbackReason}
          fetchedAt={standingsQuery.data.meta.fetchedAt}
        />

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11161F] p-6">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {comp.country} · {comp.format} · Season {comp.season}
          </p>
          <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
            {comp.name}
          </h1>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">{comp.description}</p>
        </div>

        {standings.table.length > 0 && (
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11161F] overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 font-semibold text-sm">
              Current Table · {comp.currentStage}
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                  <tr>
                    <th className="py-2.5 pl-5 text-left">#</th>
                    <th className="py-2.5 text-left">Team</th>
                    <th className="py-2.5 text-right font-mono">P</th>
                    <th className="py-2.5 text-right font-mono">W</th>
                    <th className="py-2.5 text-right font-mono">GD</th>
                    <th className="py-2.5 pr-5 text-right font-mono">Pts</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                  {standings.table.map((row) => (
                    <tr key={row.teamId}>
                      <td className="py-2.5 pl-5 font-mono text-xs tabular-nums">{row.position}</td>
                      <td className="py-2.5">
                        <Link to={`/teams/${row.teamId}`} className="inline-flex items-center gap-2 font-medium hover:text-blue-600 dark:hover:text-blue-400">
                          <TeamCrest code={row.teamCode} primaryColor={row.primaryColor} size="sm" />
                          {row.teamName}
                        </Link>
                      </td>
                      <td className="py-2.5 text-right font-mono text-xs tabular-nums">{row.played}</td>
                      <td className="py-2.5 text-right font-mono text-xs tabular-nums">{row.won}</td>
                      <td className="py-2.5 text-right font-mono text-xs tabular-nums">{row.goalDifference}</td>
                      <td className="py-2.5 pr-5 text-right font-mono font-semibold tabular-nums">{row.points}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {(compMatchesQuery.data?.data ?? []).length > 0 && (
          <div className="space-y-3">
            <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
              Fixtures &amp; Results
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {compMatchesQuery.data!.data.map((m) => (
                <MatchCard key={m.id} match={m} dataMode={mode} />
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
          Competitions &amp; Tournaments
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          League tables, group-knockout formats, single-elimination draws, and bilateral series.
        </p>
      </div>

      {competitionsQuery.isLoading ? (
        <LoadingSkeleton rows={4} />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {(competitionsQuery.data?.data ?? []).map((comp) => {
            const isFav = favoriteCompetitions.includes(comp.id);
            return (
              <div
                key={comp.id}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11161F] p-5 flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-mono text-slate-500 dark:text-slate-400 capitalize">
                      {comp.sportId} · {comp.format}
                    </span>
                    <button
                      type="button"
                      onClick={() => toggleFavoriteCompetition(comp.id)}
                      aria-label={`Favorite ${comp.name}`}
                      className="p-1 text-slate-400 hover:text-amber-500"
                    >
                      <Star className={`w-4 h-4 ${isFav ? 'fill-amber-400 text-amber-400' : ''}`} />
                    </button>
                  </div>
                  <Link to={`/competitions/${comp.id}`} className="block mt-2 group">
                    <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white group-hover:text-blue-600 dark:group-hover:text-blue-400">
                      {comp.name}
                    </h2>
                  </Link>
                  <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">{comp.description}</p>
                </div>

                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs">
                  <span className="inline-flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
                    <Trophy className="w-3.5 h-3.5" />
                    {comp.currentStage}
                  </span>
                  <Link to={`/competitions/${comp.id}`} className="font-medium text-blue-600 dark:text-blue-400 hover:underline">
                    Open →
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
