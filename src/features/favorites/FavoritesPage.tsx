import React from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Cloud, HardDrive, Trash2 } from 'lucide-react';
import { sportsApiClient } from '../../services/api/sportsApiClient';
import { usePreferencesStore } from '../../stores/usePreferencesStore';
import { useDocumentHead } from '../../hooks/useDocumentHead';
import { MatchCard } from '../../components/data-display/MatchCard';
import { EmptyState } from '../../components/feedback/StateViews';

export default function FavoritesPage() {
  useDocumentHead('Watchlist & Favorites', 'Followed teams, players, competitions, and saved matches.');

  const {
    followedTeams,
    followedPlayers,
    favoriteCompetitions,
    savedMatches,
    followedSports,
    authUser,
    syncStatus,
    syncErrorMessage,
    toggleFollowedTeam,
    toggleFollowedPlayer,
    toggleFavoriteCompetition,
    toggleSavedMatch,
  } = usePreferencesStore();

  const matchesQuery = useQuery({
    queryKey: ['matches', 'watchlist'],
    queryFn: ({ signal }) => sportsApiClient.getMatches({}, signal),
  });

  const competitionsQuery = useQuery({
    queryKey: ['competitions', 'watchlist'],
    queryFn: ({ signal }) => sportsApiClient.getCompetitions(undefined, signal),
  });

  const allMatches = matchesQuery.data?.data ?? [];
  const savedMatchObjects = allMatches.filter((m) => savedMatches.includes(m.id));
  const competitions = (competitionsQuery.data?.data ?? []).filter((c) =>
    favoriteCompetitions.includes(c.id)
  );

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
            Personalized Watchlist
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Track saved fixtures, followed clubs, players, and preferred competitions.
          </p>
        </div>

        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11161F] text-xs">
          {authUser ? (
            <>
              <Cloud className="w-3.5 h-3.5 text-emerald-500" />
              <span>
                Account Sync ({authUser.email}) · {syncStatus === 'sync-error' ? syncErrorMessage : syncStatus}
              </span>
            </>
          ) : (
            <>
              <HardDrive className="w-3.5 h-3.5 text-blue-500" />
              <span>Local Guest Storage · Saved in browser</span>
              <Link to="/auth" className="text-blue-600 dark:text-blue-400 hover:underline ml-1">
                Sign in to sync
              </Link>
            </>
          )}
        </div>
      </div>

      {/* Saved Matches */}
      <section className="space-y-3">
        <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
          Saved Matches ({savedMatchObjects.length})
        </h2>
        {savedMatchObjects.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {savedMatchObjects.map((m) => (
              <MatchCard key={m.id} match={m} dataMode={matchesQuery.data?.meta.mode ?? 'demo'} />
            ))}
          </div>
        ) : (
          <EmptyState
            title="No saved matches yet"
            description="Star any match in the Scores Center to pin it to your watchlist."
          />
        )}
      </section>

      {/* Followed Teams, Players, Competitions */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11161F] p-5 space-y-3">
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            Followed Teams ({followedTeams.length})
          </h2>
          {followedTeams.length > 0 ? (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800">
              {followedTeams.map((teamId) => (
                <li key={teamId} className="py-2 flex items-center justify-between text-sm">
                  <Link to={`/teams/${teamId}`} className="font-medium text-blue-600 dark:text-blue-400 hover:underline capitalize">
                    {teamId.replace(/-/g, ' ')}
                  </Link>
                  <button
                    type="button"
                    onClick={() => toggleFollowedTeam(teamId)}
                    aria-label={`Unfollow ${teamId}`}
                    className="p-1 text-slate-400 hover:text-red-500"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-xs text-slate-500 dark:text-slate-400">No followed teams yet.</p>
          )}
        </section>

        <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11161F] p-5 space-y-3">
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            Followed Players ({followedPlayers.length})
          </h2>
          {followedPlayers.length > 0 ? (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800">
              {followedPlayers.map((playerId) => (
                <li key={playerId} className="py-2 flex items-center justify-between text-sm">
                  <Link to={`/players/${playerId}`} className="font-medium text-blue-600 dark:text-blue-400 hover:underline capitalize">
                    {playerId.replace(/-/g, ' ')}
                  </Link>
                  <button
                    type="button"
                    onClick={() => toggleFollowedPlayer(playerId)}
                    aria-label={`Unfollow ${playerId}`}
                    className="p-1 text-slate-400 hover:text-red-500"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-xs text-slate-500 dark:text-slate-400">No followed players yet.</p>
          )}
        </section>

        <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11161F] p-5 space-y-3">
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            Favorite Competitions ({competitions.length})
          </h2>
          {competitions.length > 0 ? (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800">
              {competitions.map((comp) => (
                <li key={comp.id} className="py-2 flex items-center justify-between text-sm">
                  <Link to={`/competitions/${comp.id}`} className="font-medium text-blue-600 dark:text-blue-400 hover:underline">
                    {comp.name}
                  </Link>
                  <button
                    type="button"
                    onClick={() => toggleFavoriteCompetition(comp.id)}
                    aria-label={`Remove ${comp.name}`}
                    className="p-1 text-slate-400 hover:text-red-500"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-xs text-slate-500 dark:text-slate-400">No favorite competitions yet.</p>
          )}
        </section>
      </div>

      {savedMatches.length > 0 && savedMatchObjects.length === 0 && !matchesQuery.isLoading && (
        <button
          type="button"
          onClick={() => savedMatches.forEach((m) => toggleSavedMatch(m))}
          className="text-xs text-slate-500 hover:text-red-500 underline"
        >
          Clear unavailable saved match IDs
        </button>
      )}

      <div className="text-xs text-slate-500 dark:text-slate-400">
        Followed sports: {followedSports.join(', ') || 'None selected'}
      </div>
    </div>
  );
}
