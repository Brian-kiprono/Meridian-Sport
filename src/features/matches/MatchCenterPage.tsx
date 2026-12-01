import React, { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, Calendar, MapPin, Shield, Star, UserCheck } from 'lucide-react';
import { sportsApiClient } from '../../services/api/sportsApiClient';
import { usePreferencesStore } from '../../stores/usePreferencesStore';
import { useDocumentHead } from '../../hooks/useDocumentHead';
import { DataModeBanner, EmptyState, ErrorState, LoadingSkeleton } from '../../components/feedback/StateViews';
import { MatchStatusLabel } from '../../components/data-display/MatchCard';
import { TeamCrest } from '../../components/ui/TeamCrest';
import { formatLocalDate, formatLocalTime, formatUtcReference } from '../../utils/dateTime';
import type { TeamLineup } from '../../types/sports';

type MatchTab = 'overview' | 'commentary' | 'statistics' | 'lineups' | 'h2h' | 'standings' | 'news';

export default function MatchCenterPage() {
  const { id = '' } = useParams<{ id: string }>();
  const [activeTab, setActiveTab] = useState<MatchTab>('overview');
  const timezone = usePreferencesStore((s) => s.timezone);
  const savedMatches = usePreferencesStore((s) => s.savedMatches);
  const toggleSavedMatch = usePreferencesStore((s) => s.toggleSavedMatch);

  const matchQuery = useQuery({
    queryKey: ['match-details', id],
    queryFn: ({ signal }) => sportsApiClient.getMatchDetails(id, signal),
    enabled: Boolean(id),
  });

  const details = matchQuery.data?.data;
  const match = details?.match;

  const standingsQuery = useQuery({
    queryKey: ['standings', match?.competitionId],
    queryFn: ({ signal }) => sportsApiClient.getStandings(match!.competitionId, undefined, signal),
    enabled: Boolean(match?.competitionId) && activeTab === 'standings',
  });

  useDocumentHead(
    match ? `${match.home.shortName} vs ${match.away.shortName}` : 'Match Center',
    match ? `${match.competitionName} · ${match.venue}` : 'Detailed match statistics, timeline, and lineups.'
  );

  if (matchQuery.isLoading) {
    return (
      <div className="space-y-4">
        <LoadingSkeleton rows={4} />
      </div>
    );
  }

  if (matchQuery.isError || !details || !match) {
    return (
      <div className="space-y-4">
        <Link to="/scores" className="inline-flex items-center gap-1.5 text-sm text-blue-600 dark:text-blue-400 hover:underline">
          <ArrowLeft className="w-4 h-4" />
          Back to Scores Center
        </Link>
        <ErrorState
          title="Match not found"
          message={
            matchQuery.error instanceof Error
              ? matchQuery.error.message
              : 'The requested match identifier could not be located.'
          }
          onRetry={() => void matchQuery.refetch()}
        />
      </div>
    );
  }

  const isSaved = savedMatches.includes(match.id);
  const mode = matchQuery.data?.meta.mode ?? 'demo';

  const tabs: Array<{ id: MatchTab; label: string }> = [
    { id: 'overview', label: 'Overview' },
    { id: 'commentary', label: 'Commentary' },
    { id: 'statistics', label: 'Statistics' },
    { id: 'lineups', label: 'Lineups' },
    { id: 'h2h', label: 'Head-to-Head' },
    { id: 'standings', label: 'Standings' },
    { id: 'news', label: 'Related News' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <Link
          to="/scores"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
        >
          <ArrowLeft className="w-4 h-4" />
          Scores Center
        </Link>

        <button
          type="button"
          onClick={() => toggleSavedMatch(match.id)}
          className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
            isSaved
              ? 'border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300'
              : 'border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <Star className={`w-3.5 h-3.5 ${isSaved ? 'fill-amber-400 text-amber-400' : ''}`} />
          {isSaved ? 'Saved to Watchlist' : 'Save Match'}
        </button>
      </div>

      {matchQuery.data && (
        <DataModeBanner
          mode={matchQuery.data.meta.mode}
          provider={matchQuery.data.meta.provider}
          fallbackReason={matchQuery.data.meta.fallbackReason}
          fetchedAt={matchQuery.data.meta.fetchedAt}
          onRefresh={() => void matchQuery.refetch()}
          isRefreshing={matchQuery.isFetching}
        />
      )}

      {/* Match Header Scoreboard */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11161F] p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100 dark:border-slate-800">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <Link
              to={`/competitions/${match.competitionId}`}
              className="font-semibold text-blue-600 dark:text-blue-400 hover:underline"
            >
              {match.competitionName}
            </Link>
            <span aria-hidden="true">·</span>
            <span>{match.round}</span>
          </div>
          <MatchStatusLabel status={match.status} detail={match.statusDetail} dataMode={mode} />
        </div>

        <div className="py-6 grid grid-cols-1 md:grid-cols-3 items-center gap-6">
          {/* Home Participant */}
          <div className="flex items-center md:justify-end gap-3.5">
            <div className="md:text-right min-w-0 order-2 md:order-1">
              <Link
                to={match.sportId === 'tennis' ? `/players/${match.home.id}` : `/teams/${match.home.id}`}
                className="font-display text-lg sm:text-xl font-bold text-slate-900 dark:text-white hover:text-blue-600 dark:hover:text-blue-400"
              >
                {match.home.name}
              </Link>
              {match.home.rankingOrSeed && (
                <p className="text-xs font-mono text-slate-500 dark:text-slate-400">
                  Seed {match.home.rankingOrSeed}
                </p>
              )}
            </div>
            <div className="order-1 md:order-2">
              <TeamCrest
                code={match.home.code}
                primaryColor={match.home.primaryColor}
                secondaryColor={match.home.secondaryColor}
                size="lg"
                name={match.home.name}
              />
            </div>
          </div>

          {/* Center Scoreboard */}
          <div className="text-center space-y-2">
            {match.sportId === 'tennis' && match.tennisMeta ? (
              <div className="space-y-1">
                <div className="inline-flex items-center gap-3 font-mono text-2xl sm:text-3xl font-bold tabular-nums text-slate-900 dark:text-white">
                  {match.tennisMeta.sets.map((s, idx) => (
                    <span key={idx}>
                      {s.home}–{s.away}
                    </span>
                  ))}
                </div>
                {match.tennisMeta.currentGame && (
                  <p className="text-xs font-mono text-emerald-600 dark:text-emerald-400">
                    Current game: {match.tennisMeta.currentGame.home} – {match.tennisMeta.currentGame.away}
                  </p>
                )}
              </div>
            ) : match.sportId === 'cricket' && match.cricketMeta ? (
              <div className="space-y-1 font-mono text-sm">
                {match.cricketMeta.innings.map((inn) => (
                  <div key={inn.teamCode} className="text-slate-900 dark:text-white font-semibold tabular-nums">
                    {inn.teamCode}: {inn.runs}/{inn.wickets} ({inn.overs} ov)
                  </div>
                ))}
                {match.cricketMeta.statusNote && (
                  <p className="text-xs text-slate-500 dark:text-slate-400 font-sans">
                    {match.cricketMeta.statusNote}
                  </p>
                )}
              </div>
            ) : (
              <div className="font-mono text-3xl sm:text-5xl font-bold tabular-nums tracking-tight text-slate-900 dark:text-white">
                {match.home.score !== null && match.away.score !== null
                  ? `${match.home.score} – ${match.away.score}`
                  : 'vs'}
              </div>
            )}

            {match.footballMeta?.halfTimeScore && (
              <p className="text-xs font-mono text-slate-500 dark:text-slate-400">
                HT {match.footballMeta.halfTimeScore.home} – {match.footballMeta.halfTimeScore.away}
              </p>
            )}
            {match.basketballMeta && (
              <div className="flex justify-center gap-3 font-mono text-xs text-slate-500 dark:text-slate-400">
                {match.basketballMeta.periods.map((p) => (
                  <span key={p.label}>
                    {p.label}: {p.home}-{p.away}
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Away Participant */}
          <div className="flex items-center gap-3.5">
            <TeamCrest
              code={match.away.code}
              primaryColor={match.away.primaryColor}
              secondaryColor={match.away.secondaryColor}
              size="lg"
              name={match.away.name}
            />
            <div className="min-w-0">
              <Link
                to={match.sportId === 'tennis' ? `/players/${match.away.id}` : `/teams/${match.away.id}`}
                className="font-display text-lg sm:text-xl font-bold text-slate-900 dark:text-white hover:text-blue-600 dark:hover:text-blue-400"
              >
                {match.away.name}
              </Link>
              {match.away.rankingOrSeed && (
                <p className="text-xs font-mono text-slate-500 dark:text-slate-400">
                  Seed {match.away.rankingOrSeed}
                </p>
              )}
            </div>
          </div>
        </div>

        <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs text-slate-500 dark:text-slate-400">
          <span className="inline-flex items-center gap-1.5" title={formatUtcReference(match.kickoffUtc)}>
            <Calendar className="w-3.5 h-3.5" />
            {formatLocalDate(match.kickoffUtc, timezone)} · {formatLocalTime(match.kickoffUtc, timezone)}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <MapPin className="w-3.5 h-3.5" />
            {match.venue}
          </span>
          {match.referee && (
            <span className="inline-flex items-center gap-1.5">
              <Shield className="w-3.5 h-3.5" />
              Ref: {match.referee}
            </span>
          )}
          {match.attendance && (
            <span className="inline-flex items-center gap-1.5 font-mono tabular-nums">
              <UserCheck className="w-3.5 h-3.5" />
              {match.attendance.toLocaleString()}
            </span>
          )}
        </div>
      </section>

      {/* Match Center Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar border-b border-slate-200 dark:border-slate-800" role="tablist">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={activeTab === tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`px-4 py-2.5 text-sm font-medium whitespace-nowrap border-b-2 transition-colors ${
              activeTab === tab.id
                ? 'border-blue-600 text-blue-600 dark:text-blue-400'
                : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11161F] p-5 space-y-4">
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Chronological Match Timeline
            </h2>
            {details.events.length === 0 ? (
              <p className="text-sm text-slate-500 dark:text-slate-400">
                No match timeline events have been recorded for this fixture yet.
              </p>
            ) : (
              <ol className="space-y-3">
                {details.events.map((ev) => (
                  <li
                    key={ev.id}
                    className="flex items-start gap-3.5 pb-3 border-b border-slate-100 dark:border-slate-800/70 last:border-0 last:pb-0"
                  >
                    <span className="font-mono text-xs font-semibold text-blue-600 dark:text-blue-400 w-16 shrink-0 pt-0.5 tabular-nums">
                      {ev.minuteLabel}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-slate-900 dark:text-white">
                        {ev.playerId ? (
                          <Link to={`/players/${ev.playerId}`} className="hover:text-blue-600 dark:hover:text-blue-400">
                            {ev.playerName}
                          </Link>
                        ) : (
                          ev.playerName
                        )}
                        {ev.assistPlayerName && (
                          <span className="font-normal text-slate-500 dark:text-slate-400">
                            {' '}
                            (Assist / Out: {ev.assistPlayerName})
                          </span>
                        )}
                      </p>
                      <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">{ev.detail}</p>
                    </div>
                    <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400 capitalize shrink-0">
                      {ev.type.replace('-', ' ')}
                    </span>
                  </li>
                ))}
              </ol>
            )}
          </div>

          <div className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11161F] p-5 space-y-4">
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Key Match Statistics
            </h2>
            {details.statistics.length > 0 ? (
              <StatisticsComparisonList stats={details.statistics.slice(0, 6)} />
            ) : (
              <p className="text-sm text-slate-500 dark:text-slate-400">
                {details.statisticsUnavailableReason ?? 'Statistics are unavailable for this fixture.'}
              </p>
            )}
          </div>
        </div>
      )}

      {activeTab === 'commentary' && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11161F] p-5 space-y-3">
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            Match Commentary
          </h2>
          {details.commentary.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400">No commentary entries available.</p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800/70">
              {details.commentary.map((entry) => (
                <div key={entry.id} className="py-3 flex gap-4">
                  <span className="font-mono text-xs font-semibold text-slate-500 dark:text-slate-400 w-20 shrink-0 tabular-nums">
                    {entry.minuteLabel}
                  </span>
                  <p
                    className={`text-sm ${
                      entry.isKeyMoment
                        ? 'font-semibold text-slate-900 dark:text-white'
                        : 'text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {entry.text}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'statistics' && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11161F] p-6">
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white mb-4">
            Statistical Breakdown
          </h2>
          {details.statistics.length > 0 ? (
            <StatisticsComparisonList stats={details.statistics} />
          ) : (
            <EmptyState
              title="Detailed match statistics unavailable"
              description={
                details.statisticsUnavailableReason ??
                'The connected provider has not published statistical breakdowns for this match.'
              }
            />
          )}
        </div>
      )}

      {activeTab === 'lineups' && (
        <div className="space-y-6">
          {details.lineups ? (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <TacticalPitchPanel lineup={details.lineups.home} sideLabel="Home XI" accent="#3B82F6" />
              <TacticalPitchPanel lineup={details.lineups.away} sideLabel="Away XI" accent="#0EA5E9" />
            </div>
          ) : (
            <EmptyState
              title="Lineups unavailable"
              description={
                details.lineupsUnavailableReason ??
                'Confirmed starting lineups are not yet published by the data provider.'
              }
            />
          )}
        </div>
      )}

      {activeTab === 'h2h' && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11161F] p-6 space-y-4">
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            Head-to-Head Summary ({details.headToHead.totalPlayed} recorded meetings)
          </h2>
          <div className="grid grid-cols-3 gap-4 text-center py-4 border-y border-slate-100 dark:border-slate-800 font-mono">
            <div>
              <p className="text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
                {details.headToHead.homeWins}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 font-sans mt-1">{match.home.shortName} Wins</p>
            </div>
            <div>
              <p className="text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
                {details.headToHead.draws}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 font-sans mt-1">Draws</p>
            </div>
            <div>
              <p className="text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
                {details.headToHead.awayWins}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 font-sans mt-1">{match.away.shortName} Wins</p>
            </div>
          </div>

          {details.headToHead.recentMeetings.length > 0 && (
            <div className="divide-y divide-slate-100 dark:divide-slate-800/70">
              {details.headToHead.recentMeetings.map((m) => (
                <div key={m.id} className="py-2.5 flex items-center justify-between text-xs">
                  <span className="text-slate-500 dark:text-slate-400">
                    {formatLocalDate(m.dateUtc, timezone)} · {m.competition}
                  </span>
                  <span className="font-mono font-semibold text-slate-900 dark:text-white tabular-nums">
                    {m.homeCode} {m.homeScore} – {m.awayScore} {m.awayCode}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'standings' && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11161F] p-5">
          {standingsQuery.isLoading ? (
            <LoadingSkeleton rows={4} />
          ) : standingsQuery.data?.data?.table.length ? (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                  <tr>
                    <th className="py-2 text-left">#</th>
                    <th className="py-2 text-left">Team</th>
                    <th className="py-2 text-right font-mono">P</th>
                    <th className="py-2 text-right font-mono">GD</th>
                    <th className="py-2 text-right font-mono">Pts</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                  {standingsQuery.data.data.table.map((row) => (
                    <tr
                      key={row.teamId}
                      className={
                        row.teamId === match.home.id || row.teamId === match.away.id
                          ? 'bg-blue-600/5 font-semibold'
                          : ''
                      }
                    >
                      <td className="py-2 font-mono text-xs tabular-nums">{row.position}</td>
                      <td className="py-2">
                        <Link to={`/teams/${row.teamId}`} className="hover:text-blue-600 dark:hover:text-blue-400">
                          {row.teamName}
                        </Link>
                      </td>
                      <td className="py-2 text-right font-mono text-xs tabular-nums">{row.played}</td>
                      <td className="py-2 text-right font-mono text-xs tabular-nums">{row.goalDifference}</td>
                      <td className="py-2 text-right font-mono text-xs tabular-nums">{row.points}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-sm text-slate-500 dark:text-slate-400">
              See the full Standings &amp; Draws view for tournament bracket details.
            </p>
          )}
        </div>
      )}

      {activeTab === 'news' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {details.relatedArticles.map((art) => (
            <Link
              key={art.id}
              to={`/news/${art.id}`}
              className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11161F] p-5 hover:border-blue-500/40 transition-colors"
            >
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {art.sourceName} · {art.readTimeMinutes} min read
              </p>
              <h3 className="mt-1 font-display text-base font-semibold text-slate-900 dark:text-white">
                {art.title}
              </h3>
              <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400 line-clamp-2">{art.summary}</p>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

function StatisticsComparisonList({
  stats,
}: {
  stats: Array<{
    key: string;
    label: string;
    homeValue: number | string;
    awayValue: number | string;
    homePct?: number;
    awayPct?: number;
    unit?: string;
  }>;
}) {
  return (
    <div className="space-y-4">
      {stats.map((item) => {
        const homePct = item.homePct ?? 50;
        const awayPct = item.awayPct ?? 50;
        return (
          <div key={item.key} className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-mono font-semibold tabular-nums text-slate-900 dark:text-white">
                {item.homeValue}
                {item.unit ?? ''}
              </span>
              <span className="text-slate-500 dark:text-slate-400">{item.label}</span>
              <span className="font-mono font-semibold tabular-nums text-slate-900 dark:text-white">
                {item.awayValue}
                {item.unit ?? ''}
              </span>
            </div>
            <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden flex gap-0.5">
              <div
                className="h-full bg-blue-600 rounded-l-full"
                style={{ width: `${homePct}%` }}
                aria-hidden="true"
              />
              <div
                className="h-full bg-slate-500 dark:bg-slate-400 rounded-r-full"
                style={{ width: `${awayPct}%` }}
                aria-hidden="true"
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

function TacticalPitchPanel({
  lineup,
  sideLabel,
  accent,
}: {
  lineup: TeamLineup;
  sideLabel: string;
  accent: string;
}) {
  return (
    <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11161F] p-5 space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs text-slate-500 dark:text-slate-400">{sideLabel}</p>
          <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            {lineup.teamName}
          </h3>
        </div>
        <div className="text-right text-xs">
          <span className="font-mono font-semibold text-slate-900 dark:text-white">{lineup.formation}</span>
          {lineup.coach && <p className="text-slate-500 dark:text-slate-400">Coach: {lineup.coach}</p>}
        </div>
      </div>

      {/* Tactical SVG Pitch */}
      <div className="relative aspect-[4/5] w-full rounded-lg overflow-hidden bg-emerald-950 border border-emerald-800/70">
        <svg viewBox="0 0 100 120" className="absolute inset-0 w-full h-full" aria-hidden="true">
          <rect x="4" y="4" width="92" height="112" fill="none" stroke="rgba(255,255,255,0.22)" strokeWidth="0.6" />
          <line x1="4" y1="60" x2="96" y2="60" stroke="rgba(255,255,255,0.18)" strokeWidth="0.5" />
          <circle cx="50" cy="60" r="11" fill="none" stroke="rgba(255,255,255,0.18)" strokeWidth="0.5" />
          <rect x="26" y="4" width="48" height="16" fill="none" stroke="rgba(255,255,255,0.2)" strokeWidth="0.5" />
          <rect x="26" y="100" width="48" height="16" fill="none" stroke="rgba(255,255,255,0.2)" strokeWidth="0.5" />
        </svg>

        {lineup.starters.map((player) => (
          <div
            key={`${player.number}-${player.name}`}
            className="absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center text-center"
            style={{
              left: `${player.x}%`,
              top: `${100 - player.y}%`,
            }}
          >
            <div
              className="w-8 h-8 rounded-full flex items-center justify-center font-mono text-xs font-bold text-white border-2 border-white shadow-md"
              style={{ backgroundColor: accent }}
            >
              {player.number}
            </div>
            <div className="mt-1 px-1.5 py-0.5 rounded bg-slate-950/85 text-[10px] font-medium text-white whitespace-nowrap">
              {player.playerId ? (
                <Link to={`/players/${player.playerId}`} className="hover:underline">
                  {player.name}
                </Link>
              ) : (
                player.name
              )}
              {player.rating && <span className="ml-1 text-emerald-300 font-mono">{player.rating.toFixed(1)}</span>}
            </div>
          </div>
        ))}
      </div>

      {/* Substitutes */}
      <div>
        <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">Substitutes</p>
        <div className="flex flex-wrap gap-2">
          {lineup.substitutes.map((sub) => (
            <div
              key={sub.number}
              className="px-2.5 py-1.5 rounded-md border border-slate-200 dark:border-slate-800 text-xs text-slate-700 dark:text-slate-300 font-mono"
            >
              #{sub.number} {sub.name}{' '}
              {sub.enteredMinute && <span className="text-emerald-500">({sub.enteredMinute}&apos;)</span>}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
