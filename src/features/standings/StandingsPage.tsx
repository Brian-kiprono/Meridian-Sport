import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowUpDown } from 'lucide-react';
import { sportsApiClient } from '../../services/api/sportsApiClient';
import { useDocumentHead } from '../../hooks/useDocumentHead';
import { DataModeBanner, ErrorState, LoadingSkeleton } from '../../components/feedback/StateViews';
import { TeamCrest } from '../../components/ui/TeamCrest';

type SortField = 'position' | 'points' | 'goalDifference' | 'goalsFor';

export default function StandingsPage() {
  useDocumentHead('Standings & Tournament Brackets', 'Dynamic league tables, qualification zones, form guides, and knockout tournament rounds.');

  const competitionsQuery = useQuery({
    queryKey: ['competitions', 'standings-list'],
    queryFn: ({ signal }) => sportsApiClient.getCompetitions(undefined, signal),
  });

  const competitions = competitionsQuery.data?.data ?? [];
  const [selectedCompId, setSelectedCompId] = useState<string>('premier-league');
  const [selectedSeason, setSelectedSeason] = useState<string>('');
  const [sortField, setSortField] = useState<SortField>('position');
  const [sortAsc, setSortAsc] = useState(true);

  const activeComp = competitions.find((c) => c.id === selectedCompId) ?? competitions[0];
  const seasonParam = selectedSeason || activeComp?.season;

  const standingsQuery = useQuery({
    queryKey: ['standings', selectedCompId, seasonParam],
    queryFn: ({ signal }) => sportsApiClient.getStandings(selectedCompId, seasonParam, signal),
    enabled: Boolean(selectedCompId),
  });

  const standings = standingsQuery.data?.data;

  const sortedRows = useMemo(() => {
    const rows = [...(standings?.table ?? [])];
    rows.sort((a, b) => {
      const diff = a[sortField] - b[sortField];
      return sortAsc ? diff : -diff;
    });
    return rows;
  }, [standings, sortField, sortAsc]);

  function toggleSort(field: SortField) {
    if (sortField === field) {
      setSortAsc((v) => !v);
    } else {
      setSortField(field);
      setSortAsc(field === 'position');
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
            Standings &amp; Draws
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Competition tables, bonus-point rankings, and knockout brackets adapted to tournament format.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            aria-label="Select competition"
            value={selectedCompId}
            onChange={(e) => {
              setSelectedCompId(e.target.value);
              setSelectedSeason('');
              setSortField('position');
              setSortAsc(true);
            }}
            className="px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11161F] text-slate-900 dark:text-slate-100"
          >
            {competitions.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} ({c.sportId})
              </option>
            ))}
          </select>

          {activeComp && (
            <select
              aria-label="Select season"
              value={seasonParam ?? activeComp.season}
              onChange={(e) => setSelectedSeason(e.target.value)}
              className="px-3 py-2 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11161F] text-slate-900 dark:text-slate-100"
            >
              {activeComp.availableSeasons.map((s) => (
                <option key={s} value={s}>
                  Season {s}
                </option>
              ))}
            </select>
          )}
        </div>
      </div>

      {standingsQuery.data && (
        <DataModeBanner
          mode={standingsQuery.data.meta.mode}
          provider={standingsQuery.data.meta.provider}
          fallbackReason={standingsQuery.data.meta.fallbackReason}
          fetchedAt={standingsQuery.data.meta.fetchedAt}
        />
      )}

      {standingsQuery.isLoading ? (
        <LoadingSkeleton rows={6} />
      ) : standingsQuery.isError ? (
        <ErrorState
          message={standingsQuery.error instanceof Error ? standingsQuery.error.message : 'Unable to load standings.'}
          onRetry={() => void standingsQuery.refetch()}
        />
      ) : standings ? (
        <div className="space-y-6">
          {/* League / Group Table when present */}
          {sortedRows.length > 0 && (
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11161F] overflow-hidden">
              <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
                <div className="text-sm font-semibold text-slate-900 dark:text-white">
                  {standings.competition.name} · {standings.season}
                </div>
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  {standings.competition.currentStage}
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                    <tr>
                      <th className="py-3 pl-5 pr-2 text-left">
                        <button type="button" onClick={() => toggleSort('position')} className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-white">
                          Pos <ArrowUpDown className="w-3 h-3" />
                        </button>
                      </th>
                      <th className="py-3 px-2 text-left">Team</th>
                      <th className="py-3 px-2 text-right font-mono">P</th>
                      <th className="py-3 px-2 text-right font-mono">W</th>
                      <th className="py-3 px-2 text-right font-mono">D</th>
                      <th className="py-3 px-2 text-right font-mono">L</th>
                      <th className="py-3 px-2 text-right font-mono">
                        <button type="button" onClick={() => toggleSort('goalsFor')} className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-white">
                          GF <ArrowUpDown className="w-3 h-3" />
                        </button>
                      </th>
                      <th className="py-3 px-2 text-right font-mono">GA</th>
                      <th className="py-3 px-2 text-right font-mono">
                        <button type="button" onClick={() => toggleSort('goalDifference')} className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-white">
                          GD <ArrowUpDown className="w-3 h-3" />
                        </button>
                      </th>
                      <th className="py-3 px-2 text-right font-mono">
                        <button type="button" onClick={() => toggleSort('points')} className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-white">
                          Pts <ArrowUpDown className="w-3 h-3" />
                        </button>
                      </th>
                      <th className="py-3 pl-2 pr-5 text-right hidden md:table-cell">Recent Form</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                    {sortedRows.map((row) => (
                      <tr key={row.teamId} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors">
                        <td className="py-3 pl-5 pr-2 font-mono text-xs tabular-nums">
                          <span className="font-semibold text-slate-900 dark:text-white">{row.position}</span>
                          {row.qualificationLabel && (
                            <span
                              className="block text-[10px] font-sans text-blue-600 dark:text-blue-400 truncate max-w-[110px]"
                              title={row.qualificationLabel}
                            >
                              {row.qualificationZone === 'champions-league'
                                ? 'UCL'
                                : row.qualificationZone === 'europa'
                                  ? 'UEL'
                                  : row.qualificationZone === 'playoffs'
                                    ? 'PO'
                                    : 'REL'}
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-2">
                          <Link
                            to={`/teams/${row.teamId}`}
                            className="inline-flex items-center gap-2.5 font-medium text-slate-900 dark:text-white hover:text-blue-600 dark:hover:text-blue-400"
                          >
                            <TeamCrest code={row.teamCode} primaryColor={row.primaryColor} size="sm" />
                            <span>{row.teamName}</span>
                          </Link>
                        </td>
                        <td className="py-3 px-2 text-right font-mono tabular-nums text-slate-600 dark:text-slate-300">{row.played}</td>
                        <td className="py-3 px-2 text-right font-mono tabular-nums text-slate-600 dark:text-slate-300">{row.won}</td>
                        <td className="py-3 px-2 text-right font-mono tabular-nums text-slate-600 dark:text-slate-300">{row.drawn}</td>
                        <td className="py-3 px-2 text-right font-mono tabular-nums text-slate-600 dark:text-slate-300">{row.lost}</td>
                        <td className="py-3 px-2 text-right font-mono tabular-nums text-slate-600 dark:text-slate-300">{row.goalsFor}</td>
                        <td className="py-3 px-2 text-right font-mono tabular-nums text-slate-600 dark:text-slate-300">{row.goalsAgainst}</td>
                        <td className="py-3 px-2 text-right font-mono tabular-nums text-slate-600 dark:text-slate-300">
                          {row.goalDifference > 0 ? `+${row.goalDifference}` : row.goalDifference}
                        </td>
                        <td className="py-3 px-2 text-right font-mono font-bold tabular-nums text-slate-900 dark:text-white">
                          {row.points}
                        </td>
                        <td className="py-3 pl-2 pr-5 hidden md:table-cell">
                          <div className="flex items-center justify-end gap-1 font-mono text-[11px]">
                            {row.form.map((res, i) => (
                              <span
                                key={i}
                                aria-label={res === 'W' ? 'Win' : res === 'D' ? 'Draw' : 'Loss'}
                                className={`w-5 h-5 rounded flex items-center justify-center font-semibold ${
                                  res === 'W'
                                    ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400'
                                    : res === 'D'
                                      ? 'bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                                      : 'bg-red-500/15 text-red-700 dark:text-red-400'
                                }`}
                              >
                                {res}
                              </span>
                            ))}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="px-5 py-3 border-t border-slate-200 dark:border-slate-800 flex flex-wrap gap-4 text-xs text-slate-500 dark:text-slate-400">
                <span>UCL: Champions Cup Qualification</span>
                <span>UEL: Continental League Stage</span>
                <span>PO: Playoff Berth</span>
              </div>
            </div>
          )}

          {/* Knockout Bracket / Multi-stage Ties */}
          {standings.knockoutRounds && standings.knockoutRounds.length > 0 && (
            <div className="space-y-4">
              <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                Knockout Bracket &amp; Tournament Draw
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {standings.knockoutRounds.map((round) => (
                  <div
                    key={round.roundName}
                    className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11161F] p-5 space-y-3"
                  >
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                      {round.roundName}
                    </h3>
                    <div className="space-y-3">
                      {round.ties.map((tie) => {
                        const content = (
                          <div className="rounded-lg border border-slate-200 dark:border-slate-800 p-3.5 hover:border-blue-500/50 transition-colors space-y-1.5">
                            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                              <span>{tie.roundName}</span>
                              <span className="capitalize">{tie.status}</span>
                            </div>
                            <div className="flex items-center justify-between text-sm">
                              <span className={tie.winnerSide === 'home' ? 'font-bold text-slate-900 dark:text-white' : 'text-slate-700 dark:text-slate-300'}>
                                {tie.homeName}
                              </span>
                              <span className="font-mono text-xs tabular-nums text-slate-600 dark:text-slate-300">
                                {tie.homeScore ?? '—'}
                              </span>
                            </div>
                            <div className="flex items-center justify-between text-sm">
                              <span className={tie.winnerSide === 'away' ? 'font-bold text-slate-900 dark:text-white' : 'text-slate-700 dark:text-slate-300'}>
                                {tie.awayName}
                              </span>
                              <span className="font-mono text-xs tabular-nums text-slate-600 dark:text-slate-300">
                                {tie.awayScore ?? '—'}
                              </span>
                            </div>
                          </div>
                        );

                        return tie.matchId ? (
                          <Link key={tie.id} to={`/matches/${tie.matchId}`} className="block">
                            {content}
                          </Link>
                        ) : (
                          <div key={tie.id}>{content}</div>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      ) : null}
    </div>
  );
}
