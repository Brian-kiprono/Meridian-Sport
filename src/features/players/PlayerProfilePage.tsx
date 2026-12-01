import React, { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, Bookmark } from 'lucide-react';
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { sportsApiClient } from '../../services/api/sportsApiClient';
import { usePreferencesStore } from '../../stores/usePreferencesStore';
import { useDocumentHead } from '../../hooks/useDocumentHead';
import { DataModeBanner, ErrorState, LoadingSkeleton } from '../../components/feedback/StateViews';

const COMPARE_CANDIDATES = [
  { id: 'bukayo-saka', label: 'Bukayo Saka (Football)' },
  { id: 'martin-odegaard', label: 'Martin Ødegaard (Football)' },
  { id: 'mohamed-salah', label: 'Mohamed Salah (Football)' },
  { id: 'erling-haaland', label: 'Erling Haaland (Football)' },
  { id: 'cole-palmer', label: 'Cole Palmer (Football)' },
  { id: 'jayson-tatum', label: 'Jayson Tatum (Basketball)' },
  { id: 'nikola-jokic', label: 'Nikola Jokić (Basketball)' },
  { id: 'carlos-alcaraz', label: 'Carlos Alcaraz (Tennis)' },
  { id: 'jannik-sinner', label: 'Jannik Sinner (Tennis)' },
  { id: 'shubman-gill', label: 'Shubman Gill (Cricket)' },
];

export default function PlayerProfilePage() {
  const { id = '' } = useParams<{ id: string }>();
  const [selectedSeason, setSelectedSeason] = useState<string>('all');
  const [comparePlayerId, setComparePlayerId] = useState<string>('');

  const followedPlayers = usePreferencesStore((s) => s.followedPlayers);
  const toggleFollowedPlayer = usePreferencesStore((s) => s.toggleFollowedPlayer);

  const playerQuery = useQuery({
    queryKey: ['player', id],
    queryFn: ({ signal }) => sportsApiClient.getPlayer(id, signal),
    enabled: Boolean(id),
  });

  const compareQuery = useQuery({
    queryKey: ['player', comparePlayerId],
    queryFn: ({ signal }) => sportsApiClient.getPlayer(comparePlayerId, signal),
    enabled: Boolean(comparePlayerId) && comparePlayerId !== id,
  });

  const payload = playerQuery.data?.data;
  const player = payload?.player;
  useDocumentHead(
    player ? `${player.name} — Player Profile` : 'Player Profile',
    player ? `${player.name} (${player.teamName}) career statistics and performance trends.` : undefined
  );

  const filteredHistory = useMemo(() => {
    if (!player) return [];
    if (selectedSeason === 'all') return player.seasonHistory;
    return player.seasonHistory.filter((s) => s.season === selectedSeason);
  }, [player, selectedSeason]);

  if (playerQuery.isLoading) return <LoadingSkeleton rows={4} />;
  if (playerQuery.isError || !payload || !player) {
    return (
      <div className="space-y-4">
        <Link to="/" className="inline-flex items-center gap-1.5 text-sm text-blue-600 dark:text-blue-400 hover:underline">
          <ArrowLeft className="w-4 h-4" />
          Back to Overview
        </Link>
        <ErrorState
          title="Player profile unavailable"
          message={playerQuery.error instanceof Error ? playerQuery.error.message : 'Player not found.'}
        />
      </div>
    );
  }

  const isFollowing = followedPlayers.includes(player.id);
  const comparePlayer = compareQuery.data?.data?.player;

  const primaryLabel =
    player.sportId === 'football'
      ? 'Goals'
      : player.sportId === 'basketball'
        ? 'PPG'
        : player.sportId === 'tennis'
          ? 'Match Wins'
          : 'Runs';
  const secondaryLabel =
    player.sportId === 'football'
      ? 'Assists'
      : player.sportId === 'basketball'
        ? 'RPG'
        : player.sportId === 'tennis'
          ? 'Titles'
          : 'Wickets';

  return (
    <div className="space-y-6">
      {playerQuery.data && (
        <DataModeBanner
          mode={playerQuery.data.meta.mode}
          provider={playerQuery.data.meta.provider}
          fallbackReason={playerQuery.data.meta.fallbackReason}
          fetchedAt={playerQuery.data.meta.fetchedAt}
        />
      )}

      {/* Player Header */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11161F] p-6 flex flex-wrap items-start justify-between gap-6">
        <div className="flex items-start gap-4">
          <div className="w-16 h-16 rounded-xl bg-blue-600/15 border border-blue-500/30 flex items-center justify-center font-mono text-xl font-bold text-blue-600 dark:text-blue-400 shrink-0">
            {player.jerseyNumber !== undefined ? `#${player.jerseyNumber}` : player.countryCode}
          </div>
          <div className="space-y-1.5">
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
              {player.name}
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {player.position} ·{' '}
              {payload.team ? (
                <Link to={`/teams/${payload.team.id}`} className="text-blue-600 dark:text-blue-400 hover:underline">
                  {payload.team.name}
                </Link>
              ) : (
                player.teamName
              )}{' '}
              · {player.nationality} · Age {player.age}
              {player.height ? ` · ${player.height}` : ''}
            </p>
            <p className="text-sm text-slate-600 dark:text-slate-300 max-w-2xl pt-1">{player.bio}</p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => toggleFollowedPlayer(player.id)}
          className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg border transition-colors ${
            isFollowing
              ? 'bg-blue-600 border-blue-600 text-white'
              : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <Bookmark className="w-3.5 h-3.5" />
          {isFollowing ? 'Following Player' : 'Follow Player'}
        </button>
      </section>

      {/* Current Season Metrics */}
      <section className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {Object.entries(player.currentSeasonStats).map(([key, value]) => (
          <div key={key} className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11161F] p-4">
            <p className="text-xs text-slate-500 dark:text-slate-400">{key}</p>
            <p className="mt-1 font-mono text-xl font-bold tabular-nums text-slate-900 dark:text-white">{value}</p>
          </div>
        ))}
      </section>

      {/* Performance Trend Chart + Season Selector */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11161F] p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
              Multi-Season Performance Trend
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Source: Meridian Sample Player Career Ledger · {player.sportId}
            </p>
          </div>

          <select
            aria-label="Filter season"
            value={selectedSeason}
            onChange={(e) => setSelectedSeason(e.target.value)}
            className="px-3 py-1.5 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100"
          >
            <option value="all">All Seasons</option>
            {player.seasonHistory.map((s) => (
              <option key={s.season} value={s.season}>
                {s.season}
              </option>
            ))}
          </select>
        </div>

        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={filteredHistory}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
              <XAxis dataKey="season" stroke="#94A3B8" fontSize={12} />
              <YAxis stroke="#94A3B8" fontSize={12} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#0F172A',
                  borderColor: '#334155',
                  borderRadius: '8px',
                  color: '#F8FAFC',
                  fontSize: '12px',
                }}
              />
              <Legend />
              <Line
                type="monotone"
                dataKey="primaryMetric"
                name={primaryLabel}
                stroke="#3B82F6"
                strokeWidth={2.5}
                dot={{ r: 4 }}
              />
              <Line
                type="monotone"
                dataKey="secondaryMetric"
                name={secondaryLabel}
                stroke="#10B981"
                strokeWidth={2.5}
                dot={{ r: 4 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* Player Comparison Tool */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11161F] p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
              Player Statistical Comparison
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Select another player to inspect side-by-side current season figures.
            </p>
          </div>
          <select
            aria-label="Select player to compare"
            value={comparePlayerId}
            onChange={(e) => setComparePlayerId(e.target.value)}
            className="px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100"
          >
            <option value="">Choose comparison player...</option>
            {COMPARE_CANDIDATES.filter((c) => c.id !== player.id).map((c) => (
              <option key={c.id} value={c.id}>
                {c.label}
              </option>
            ))}
          </select>
        </div>

        {comparePlayer ? (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                <tr>
                  <th className="py-2 text-left">Metric</th>
                  <th className="py-2 text-right font-semibold text-slate-900 dark:text-white">{player.name}</th>
                  <th className="py-2 text-right font-semibold text-slate-900 dark:text-white">{comparePlayer.name}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                {Array.from(
                  new Set([
                    ...Object.keys(player.currentSeasonStats),
                    ...Object.keys(comparePlayer.currentSeasonStats),
                  ])
                ).map((metric) => (
                  <tr key={metric}>
                    <td className="py-2 text-slate-600 dark:text-slate-400">{metric}</td>
                    <td className="py-2 text-right font-mono tabular-nums font-medium text-slate-900 dark:text-white">
                      {player.currentSeasonStats[metric] ?? '—'}
                    </td>
                    <td className="py-2 text-right font-mono tabular-nums font-medium text-slate-900 dark:text-white">
                      {comparePlayer.currentSeasonStats[metric] ?? '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-xs text-slate-500 dark:text-slate-400">
            No comparison player selected yet.
          </p>
        )}
      </section>
    </div>
  );
}
