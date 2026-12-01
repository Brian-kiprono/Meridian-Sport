import React, { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Info } from 'lucide-react';
import { sportsApiClient } from '../../services/api/sportsApiClient';
import { useDocumentHead } from '../../hooks/useDocumentHead';
import { DataModeBanner, ErrorState, LoadingSkeleton } from '../../components/feedback/StateViews';

const RADAR_PAIR_OPTIONS = [
  { id: 'football', label: 'Football Attackers: B. Saka vs M. Salah', a: 'bukayo-saka', b: 'mohamed-salah' },
  { id: 'basketball', label: 'Basketball Stars: J. Tatum vs N. Jokić', a: 'jayson-tatum', b: 'nikola-jokic' },
];

export default function AnalyticsPage() {
  useDocumentHead(
    'Analytics Lab',
    'Interactive team scoring trends, home/away splits, possession comparisons, and player radar analysis.'
  );

  const [radarPair, setRadarPair] = useState<'football' | 'basketball'>('football');

  const analyticsQuery = useQuery({
    queryKey: ['analytics-overview'],
    queryFn: ({ signal }) => sportsApiClient.getAnalytics(signal),
  });

  const selectedPair = RADAR_PAIR_OPTIONS.find((p) => p.id === radarPair) ?? RADAR_PAIR_OPTIONS[0];

  const playerAQuery = useQuery({
    queryKey: ['player', selectedPair.a],
    queryFn: ({ signal }) => sportsApiClient.getPlayer(selectedPair.a, signal),
  });
  const playerBQuery = useQuery({
    queryKey: ['player', selectedPair.b],
    queryFn: ({ signal }) => sportsApiClient.getPlayer(selectedPair.b, signal),
  });

  const radarData = useMemo(() => {
    const aMetrics = playerAQuery.data?.data?.player.radarMetrics ?? [];
    const bMetrics = playerBQuery.data?.data?.player.radarMetrics ?? [];
    if (!aMetrics.length || !bMetrics.length) return [];
    return aMetrics.map((item, idx) => ({
      metric: item.metric,
      playerA: item.value,
      playerB: bMetrics[idx]?.value ?? 0,
    }));
  }, [playerAQuery.data, playerBQuery.data]);

  const analytics = analyticsQuery.data?.data;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
          Sports Intelligence &amp; Analytics Lab
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Interactive performance trends, venue splits, and multi-metric player comparisons.
        </p>
      </div>

      {analyticsQuery.data && (
        <DataModeBanner
          mode={analyticsQuery.data.meta.mode}
          provider={analyticsQuery.data.meta.provider}
          fallbackReason={analyticsQuery.data.meta.fallbackReason}
          fetchedAt={analyticsQuery.data.meta.fetchedAt}
        />
      )}

      {analyticsQuery.isLoading ? (
        <LoadingSkeleton rows={4} />
      ) : analyticsQuery.isError || !analytics ? (
        <ErrorState
          title="Analytics overview unavailable"
          message={
            analyticsQuery.error instanceof Error
              ? analyticsQuery.error.message
              : 'Detailed multi-match analytics require a provider with historical aggregation enabled.'
          }
          onRetry={() => void analyticsQuery.refetch()}
        />
      ) : (
        <>
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11161F] p-4 flex items-start gap-3 text-xs text-slate-600 dark:text-slate-300">
            <Info className="w-4 h-4 text-blue-500 shrink-0 mt-0.5" />
            <div className="space-y-0.5">
              <p className="font-semibold text-slate-900 dark:text-white">
                {analytics.sourceLabel} · {analytics.periodLabel}
              </p>
              <p>{analytics.methodologyNote}</p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Scoring Trends Line Chart */}
            <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11161F] p-5 space-y-3">
              <div>
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                  Goals Scored by Matchweek (MW 9–14)
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">Unit: Goals per match</p>
              </div>
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={analytics.teamScoringTrends}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
                    <XAxis dataKey="matchweek" stroke="#94A3B8" fontSize={12} />
                    <YAxis stroke="#94A3B8" fontSize={12} allowDecimals={false} />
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
                    <Line type="monotone" dataKey="arsenal" name="Arsenal" stroke="#EF4444" strokeWidth={2.5} />
                    <Line type="monotone" dataKey="manCity" name="Man City" stroke="#38BDF8" strokeWidth={2.5} />
                    <Line type="monotone" dataKey="liverpool" name="Liverpool" stroke="#10B981" strokeWidth={2.5} />
                    <Line type="monotone" dataKey="realMadrid" name="Real Madrid" stroke="#F59E0B" strokeWidth={2.5} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </section>

            {/* Home vs Away Bar Chart */}
            <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11161F] p-5 space-y-3">
              <div>
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                  Home vs. Away Win Percentage
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">Unit: Win % across current season fixtures</p>
              </div>
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={analytics.homeAwaySplit}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
                    <XAxis dataKey="teamCode" stroke="#94A3B8" fontSize={12} />
                    <YAxis stroke="#94A3B8" fontSize={12} domain={[0, 100]} unit="%" />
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
                    <Bar dataKey="homeWinPct" name="Home Win %" fill="#3B82F6" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="awayWinPct" name="Away Win %" fill="#64748B" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>

            {/* Possession & Shot Volume Area Chart */}
            <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11161F] p-5 space-y-3">
              <div>
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                  Possession Share &amp; Shot Volume
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Average possession (%) alongside shots per match
                </p>
              </div>
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={analytics.possessionVsShots}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
                    <XAxis dataKey="teamCode" stroke="#94A3B8" fontSize={12} />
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
                    <Area
                      type="monotone"
                      dataKey="possessionPct"
                      name="Possession %"
                      stroke="#3B82F6"
                      fill="#3B82F6"
                      fillOpacity={0.2}
                    />
                    <Area
                      type="monotone"
                      dataKey="shotsPerGame"
                      name="Shots / Game"
                      stroke="#10B981"
                      fill="#10B981"
                      fillOpacity={0.2}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </section>

            {/* Multi-Metric Player Radar Comparison */}
            <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11161F] p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                    Multi-Metric Player Profile Radar
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Normalized 0–100 index scale</p>
                </div>
                <select
                  aria-label="Select player comparison pair"
                  value={radarPair}
                  onChange={(e) => setRadarPair(e.target.value as 'football' | 'basketball')}
                  className="px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-slate-200"
                >
                  {RADAR_PAIR_OPTIONS.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.label}
                    </option>
                  ))}
                </select>
              </div>

              {radarData.length > 0 ? (
                <div className="h-72 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <RadarChart data={radarData}>
                      <PolarGrid stroke="rgba(148,163,184,0.25)" />
                      <PolarAngleAxis dataKey="metric" stroke="#94A3B8" fontSize={11} />
                      <PolarRadiusAxis angle={30} domain={[0, 100]} stroke="#64748B" fontSize={10} />
                      <Radar
                        name={playerAQuery.data?.data.player.shortName ?? 'Player A'}
                        dataKey="playerA"
                        stroke="#3B82F6"
                        fill="#3B82F6"
                        fillOpacity={0.25}
                      />
                      <Radar
                        name={playerBQuery.data?.data.player.shortName ?? 'Player B'}
                        dataKey="playerB"
                        stroke="#10B981"
                        fill="#10B981"
                        fillOpacity={0.25}
                      />
                      <Legend />
                      <Tooltip />
                    </RadarChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <LoadingSkeleton rows={3} />
              )}
            </section>
          </div>

          {/* Exact Tabular Values (Accessible Alternative to Charts) */}
          <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11161F] overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800">
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                Exact Team Metrics Table
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                  <tr>
                    <th className="py-2.5 pl-5 text-left">Club</th>
                    <th className="py-2.5 text-right font-mono">Possession %</th>
                    <th className="py-2.5 text-right font-mono">Shots / G</th>
                    <th className="py-2.5 pr-5 text-right font-mono">Goals / G</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                  {analytics.possessionVsShots.map((row) => (
                    <tr key={row.teamCode}>
                      <td className="py-2.5 pl-5 font-medium text-slate-900 dark:text-white">
                        {row.teamName}
                      </td>
                      <td className="py-2.5 text-right font-mono tabular-nums">{row.possessionPct.toFixed(1)}%</td>
                      <td className="py-2.5 text-right font-mono tabular-nums">{row.shotsPerGame.toFixed(1)}</td>
                      <td className="py-2.5 pr-5 text-right font-mono tabular-nums">{row.goalsPerGame.toFixed(2)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
