import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { SportId } from '../types/sports';
import type { AuthUserProfile } from '../services/auth/authService';
import {
  userRepository,
  type NotificationPrefs,
  type PersistedUserBundle,
} from '../services/database/userRepository';

interface PreferencesState {
  theme: 'dark' | 'light';
  timezone: string;
  followedSports: SportId[];
  followedTeams: string[];
  followedPlayers: string[];
  favoriteCompetitions: string[];
  savedMatches: string[];
  recentSearches: string[];
  notificationPreferences: NotificationPrefs;
  authUser: AuthUserProfile | null;
  syncStatus: 'local-guest' | 'syncing' | 'synced' | 'sync-error';
  syncErrorMessage: string | null;

  setTheme: (theme: 'dark' | 'light') => void;
  toggleTheme: () => void;
  setTimezone: (timezone: string) => void;
  toggleFollowedSport: (sportId: SportId) => void;
  toggleFollowedTeam: (teamId: string) => void;
  toggleFollowedPlayer: (playerId: string) => void;
  toggleFavoriteCompetition: (competitionId: string) => void;
  toggleSavedMatch: (matchId: string) => void;
  addRecentSearch: (query: string) => void;
  clearRecentSearches: () => void;
  updateNotificationPreferences: (patch: Partial<NotificationPrefs>) => void;
  setAuthUser: (user: AuthUserProfile | null) => Promise<void>;
  resetLocalPreferences: () => void;
}

const DEFAULT_NOTIFICATION_PREFS: NotificationPrefs = {
  enabled: false,
  matchStarting: true,
  goalsAndScores: true,
  halftimeAndFulltime: false,
  teamNews: false,
};

function applyThemeToDom(theme: 'dark' | 'light') {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  if (theme === 'dark') {
    root.classList.add('dark');
  } else {
    root.classList.remove('dark');
  }
}

async function syncToCloudIfAuthenticated(state: PreferencesState, set: (partial: Partial<PreferencesState>) => void) {
  if (!state.authUser || state.authUser.isGuest) return;
  set({ syncStatus: 'syncing', syncErrorMessage: null });
  try {
    const bundle: PersistedUserBundle = {
      theme: state.theme,
      timezone: state.timezone,
      followedSports: state.followedSports,
      followedTeams: state.followedTeams,
      followedPlayers: state.followedPlayers,
      favoriteCompetitions: state.favoriteCompetitions,
      savedMatches: state.savedMatches,
      notificationPreferences: state.notificationPreferences,
    };
    await userRepository.saveCloudProfile(state.authUser.uid, bundle);
    set({ syncStatus: 'synced', syncErrorMessage: null });
  } catch (err) {
    set({
      syncStatus: 'sync-error',
      syncErrorMessage: err instanceof Error ? err.message : 'Cloud sync failed.',
    });
  }
}

export const usePreferencesStore = create<PreferencesState>()(
  persist(
    (set, get) => ({
      theme: 'dark',
      timezone: 'auto',
      followedSports: ['football', 'basketball', 'tennis', 'cricket'],
      followedTeams: ['arsenal', 'boston-celtics'],
      followedPlayers: ['bukayo-saka', 'jannik-sinner'],
      favoriteCompetitions: ['premier-league', 'euro-hoops'],
      savedMatches: ['epl-ars-che-live'],
      recentSearches: [],
      notificationPreferences: DEFAULT_NOTIFICATION_PREFS,
      authUser: null,
      syncStatus: 'local-guest',
      syncErrorMessage: null,

      setTheme: (theme) => {
        applyThemeToDom(theme);
        set({ theme });
        void syncToCloudIfAuthenticated(get(), set);
      },

      toggleTheme: () => {
        const next = get().theme === 'dark' ? 'light' : 'dark';
        applyThemeToDom(next);
        set({ theme: next });
        void syncToCloudIfAuthenticated(get(), set);
      },

      setTimezone: (timezone) => {
        set({ timezone });
        void syncToCloudIfAuthenticated(get(), set);
      },

      toggleFollowedSport: (sportId) => {
        const cur = get().followedSports;
        const next = cur.includes(sportId) ? cur.filter((s) => s !== sportId) : [...cur, sportId];
        set({ followedSports: next });
        void syncToCloudIfAuthenticated(get(), set);
      },

      toggleFollowedTeam: (teamId) => {
        const cur = get().followedTeams;
        const next = cur.includes(teamId) ? cur.filter((id) => id !== teamId) : [...cur, teamId];
        set({ followedTeams: next });
        void syncToCloudIfAuthenticated(get(), set);
      },

      toggleFollowedPlayer: (playerId) => {
        const cur = get().followedPlayers;
        const next = cur.includes(playerId) ? cur.filter((id) => id !== playerId) : [...cur, playerId];
        set({ followedPlayers: next });
        void syncToCloudIfAuthenticated(get(), set);
      },

      toggleFavoriteCompetition: (competitionId) => {
        const cur = get().favoriteCompetitions;
        const next = cur.includes(competitionId)
          ? cur.filter((id) => id !== competitionId)
          : [...cur, competitionId];
        set({ favoriteCompetitions: next });
        void syncToCloudIfAuthenticated(get(), set);
      },

      toggleSavedMatch: (matchId) => {
        const cur = get().savedMatches;
        const next = cur.includes(matchId) ? cur.filter((id) => id !== matchId) : [...cur, matchId];
        set({ savedMatches: next });
        void syncToCloudIfAuthenticated(get(), set);
      },

      addRecentSearch: (query) => {
        const trimmed = query.trim();
        if (!trimmed) return;
        const next = [trimmed, ...get().recentSearches.filter((q) => q !== trimmed)].slice(0, 6);
        set({ recentSearches: next });
      },

      clearRecentSearches: () => set({ recentSearches: [] }),

      updateNotificationPreferences: (patch) => {
        const next = { ...get().notificationPreferences, ...patch };
        set({ notificationPreferences: next });
        void syncToCloudIfAuthenticated(get(), set);
      },

      setAuthUser: async (user) => {
        if (!user || user.isGuest) {
          set({ authUser: null, syncStatus: 'local-guest', syncErrorMessage: null });
          return;
        }
        set({ authUser: user, syncStatus: 'syncing', syncErrorMessage: null });
        try {
          const cloud = await userRepository.loadCloudProfile(user.uid);
          if (cloud) {
            const nextTheme = cloud.theme ?? get().theme;
            applyThemeToDom(nextTheme);
            set({
              theme: nextTheme,
              timezone: cloud.timezone ?? get().timezone,
              followedSports: cloud.followedSports ?? get().followedSports,
              followedTeams: cloud.followedTeams ?? get().followedTeams,
              followedPlayers: cloud.followedPlayers ?? get().followedPlayers,
              favoriteCompetitions: cloud.favoriteCompetitions ?? get().favoriteCompetitions,
              savedMatches: cloud.savedMatches ?? get().savedMatches,
              notificationPreferences: cloud.notificationPreferences ?? get().notificationPreferences,
              syncStatus: 'synced',
            });
          } else {
            await syncToCloudIfAuthenticated(get(), set);
          }
        } catch (err) {
          set({
            syncStatus: 'sync-error',
            syncErrorMessage: err instanceof Error ? err.message : 'Unable to sync account preferences.',
          });
        }
      },

      resetLocalPreferences: () => {
        applyThemeToDom('dark');
        set({
          theme: 'dark',
          timezone: 'auto',
          followedSports: ['football', 'basketball', 'tennis', 'cricket'],
          followedTeams: [],
          followedPlayers: [],
          favoriteCompetitions: [],
          savedMatches: [],
          recentSearches: [],
          notificationPreferences: DEFAULT_NOTIFICATION_PREFS,
        });
      },
    }),
    {
      name: 'meridian-sport-prefs-v1',
      partialize: (state) => ({
        theme: state.theme,
        timezone: state.timezone,
        followedSports: state.followedSports,
        followedTeams: state.followedTeams,
        followedPlayers: state.followedPlayers,
        favoriteCompetitions: state.favoriteCompetitions,
        savedMatches: state.savedMatches,
        recentSearches: state.recentSearches,
        notificationPreferences: state.notificationPreferences,
      }),
      onRehydrateStorage: () => (state) => {
        if (state) applyThemeToDom(state.theme);
      },
    }
  )
);
