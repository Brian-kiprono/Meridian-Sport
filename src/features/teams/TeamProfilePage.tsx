import React, { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, Bookmark, MapPin, User } from 'lucide-react';
import { sportsApiClient } from '../../services/api/sportsApiClient';
import { usePreferencesStore } from '../../stores/usePreferencesStore';
import { useDocumentHead } from '../../hooks/useDocumentHead';
import { DataModeBanner, EmptyState, ErrorState, LoadingSkeleton } from '../../components/feedback/StateViews';
import { MatchCard } from '../../components/data-display/MatchCard';
import { TeamCrest } from '../../components/ui/TeamCrest';

type TeamTab = 'overview' | 'fixtures' | 'results' | 'squad' | 'news';

export default function TeamProfilePage() {
  const { id = '' } = useParams<{ id: string }>();
  const [tab, setTab] = useState<TeamTab>('overview');
  const followedTeams = usePreferencesStore((s) => s.followedTeams);
  const toggleFollowedTeam = usePreferencesStore((s) => s.toggleFollowedTeam);

  const teamQuery = useQuery({
    queryKey: ['team', id],
    queryFn: ({ signal }) => sportsApiClient.getTeam(id, signal),
    enabled: Boolean(id),
  });

  const payload = teamQuery.data?.data;
  const team = payload?.team;
  useDocumentHead(team ? team.name : 'Team Profile', team ? `${team.name} fixtures, squad, and statistics.` : undefined);

  if (teamQuery.isLoading) return <LoadingSkeleton rows={4} />;
  if (teamQuery.isError || !payload || !team) {
    return (
      <div className="space-y-4">
        <Link to="/standings" className="inline-flex items-center gap-1.5 text-sm text-blue-600 dark:text-blue-400 hover:underline">
          <ArrowLeft className="w-4 h-4" />
          Back to Standings
        </Link>
        <ErrorState
          title="Team profile unavailable"
          message={teamQuery.error instanceof Error ? teamQuery.error.message : 'Team not found.'}
        />
      </div>
    );
  }

  const isFollowing = followedTeams.includes(team.id);
  const mode = teamQuery.data?.meta.mode ?? 'demo';

  return (
    <div className="space-y-6">
      {teamQuery.data && (
        <DataModeBanner
          mode={teamQuery.data.meta.mode}
          provider={teamQuery.data.meta.provider}
          fallbackReason={teamQuery.data.meta.fallbackReason}
          fetchedAt={teamQuery.data.meta.fetchedAt}
        />
      )}

      {/* Team Header */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11161F] p-6 flex flex-wrap items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          <TeamCrest
            code={team.code}
            primaryColor={team.primaryColor}
            secondaryColor={team.secondaryColor}
            size="lg"
            name={team.name}
          />
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
              {team.name}
            </h1>
            <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
              <span>{team.country}</span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5" />
                {team.venue}
              </span>
              {team.coach && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1">
                    <User className="w-3.5 h-3.5" />
                    Manager: {team.coach}
                  </span>
                </>
              )}
              {team.foundedYear && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>Est. {team.foundedYear}</span>
                </>
              )}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => toggleFollowedTeam(team.id)}
          className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg border transition-colors ${
            isFollowing
              ? 'bg-blue-600 border-blue-600 text-white'
              : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <Bookmark className="w-3.5 h-3.5" />
          {isFollowing ? 'Following Team' : 'Follow Team'}
        </button>
      </section>

      {/* Summary KPI strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <StatTile label="Played" value={team.summaryStats.played} />
        <StatTile label="Win Rate" value={`${team.summaryStats.winPct}%`} />
        <StatTile label="Scored / Conceded" value={`${team.summaryStats.scored} / ${team.summaryStats.conceded}`} />
        <StatTile label="Home Record" value={team.summaryStats.homeRecord} />
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar border-b border-slate-200 dark:border-slate-800" role="tablist">
        {(['overview', 'fixtures', 'results', 'squad', 'news'] as const).map((t) => (
          <button
            key={t}
            type="button"
            role="tab"
            aria-selected={tab === t}
            onClick={() => setTab(t)}
            className={`px-4 py-2.5 text-sm font-medium capitalize border-b-2 transition-colors ${
              tab === t
                ? 'border-blue-600 text-blue-600 dark:text-blue-400'
                : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {tab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="space-y-3">
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Upcoming &amp; Active Fixtures
            </h2>
            {payload.fixtures.length > 0 ? (
              payload.fixtures.map((m) => <MatchCard key={m.id} match={m} dataMode={mode} compact />)
            ) : (
              <EmptyState title="No upcoming fixtures listed" description="Check the full competition calendar." />
            )}
          </div>
          <div className="space-y-3">
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Featured Squad Players
            </h2>
            {payload.squad.length > 0 ? (
              <div className="divide-y divide-slate-200 dark:divide-slate-800 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11161F]">
                {payload.squad.map((p) => (
                  <Link
                    key={p.id}
                    to={`/players/${p.id}`}
                    className="flex items-center justify-between px-4 py-3 hover:bg-slate-50 dark:hover:bg-slate-800/40"
                  >
                    <div>
                      <p className="text-sm font-semibold text-slate-900 dark:text-white">{p.name}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {p.position} · {p.nationality}
                      </p>
                    </div>
                    <span className="font-mono text-sm font-semibold text-slate-600 dark:text-slate-300">
                      #{p.jerseyNumber ?? '-'}
                    </span>
                  </Link>
                ))}
              </div>
            ) : (
              <EmptyState title="Full squad roster unavailable" description="Only featured key players are indexed in this view." />
            )}
          </div>
        </div>
      )}

      {tab === 'fixtures' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {payload.fixtures.length > 0 ? (
            payload.fixtures.map((m) => <MatchCard key={m.id} match={m} dataMode={mode} />)
          ) : (
            <EmptyState title="No upcoming fixtures" description="No scheduled fixtures found for this team." />
          )}
        </div>
      )}

      {tab === 'results' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {payload.results.length > 0 ? (
            payload.results.map((m) => <MatchCard key={m.id} match={m} dataMode={mode} />)
          ) : (
            <EmptyState title="No recent completed results" description="No completed matches indexed for this team." />
          )}
        </div>
      )}

      {tab === 'squad' && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11161F] divide-y divide-slate-200 dark:divide-slate-800">
          {payload.squad.length > 0 ? (
            payload.squad.map((p) => (
              <Link
                key={p.id}
                to={`/players/${p.id}`}
                className="flex items-center justify-between px-5 py-3.5 hover:bg-slate-50 dark:hover:bg-slate-800/40"
              >
                <div>
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">{p.name}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {p.position} · Age {p.age} · {p.nationality}
                  </p>
                </div>
                <span className="font-mono text-xs text-blue-600 dark:text-blue-400">View profile →</span>
              </Link>
            ))
          ) : (
            <div className="p-6 text-sm text-slate-500 dark:text-slate-400">
              Individual player profiles for this club are awaiting provider indexing.
            </div>
          )}
        </div>
      )}

      {tab === 'news' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {payload.articles.map((art) => (
            <Link
              key={art.id}
              to={`/news/${art.id}`}
              className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11161F] p-5 hover:border-blue-500/40"
            >
              <p className="text-xs text-slate-500 dark:text-slate-400">{art.sourceName}</p>
              <h3 className="mt-1 font-display text-base font-semibold text-slate-900 dark:text-white">
                {art.title}
              </h3>
              <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">{art.summary}</p>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

function StatTile({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11161F] p-4">
      <p className="text-xs text-slate-500 dark:text-slate-400">{label}</p>
      <p className="mt-1 font-mono text-xl font-bold tabular-nums text-slate-900 dark:text-white">{value}</p>
    </div>
  );
}
