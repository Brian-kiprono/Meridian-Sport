import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { getFirebaseClients } from '../firebase/firebaseApp';
import type { SportId } from '../../types/sports';

export interface NotificationPrefs {
  enabled: boolean;
  matchStarting: boolean;
  goalsAndScores: boolean;
  halftimeAndFulltime: boolean;
  teamNews: boolean;
}

export interface PersistedUserBundle {
  theme: 'dark' | 'light';
  timezone: string;
  followedSports: SportId[];
  followedTeams: string[];
  followedPlayers: string[];
  favoriteCompetitions: string[];
  savedMatches: string[];
  notificationPreferences: NotificationPrefs;
  updatedAt?: string;
}

export const FIRESTORE_COLLECTIONS = {
  users: 'users',
  userPreferences: 'userPreferences',
  favorites: 'favorites',
  followedTeams: 'followedTeams',
  followedPlayers: 'followedPlayers',
  savedMatches: 'savedMatches',
  notificationPreferences: 'notificationPreferences',
  userNotifications: 'userNotifications',
} as const;

export const userRepository = {
  async loadCloudProfile(uid: string): Promise<Partial<PersistedUserBundle> | null> {
    const clients = getFirebaseClients();
    if (!clients) return null;

    const [prefsSnap, favsSnap, notifSnap] = await Promise.all([
      getDoc(doc(clients.db, FIRESTORE_COLLECTIONS.userPreferences, uid)),
      getDoc(doc(clients.db, FIRESTORE_COLLECTIONS.favorites, uid)),
      getDoc(doc(clients.db, FIRESTORE_COLLECTIONS.notificationPreferences, uid)),
    ]);

    const result: Partial<PersistedUserBundle> = {};

    if (prefsSnap.exists()) {
      const d = prefsSnap.data();
      if (d.theme === 'dark' || d.theme === 'light') result.theme = d.theme;
      if (typeof d.timezone === 'string') result.timezone = d.timezone;
      if (Array.isArray(d.followedSports)) result.followedSports = d.followedSports as SportId[];
    }

    if (favsSnap.exists()) {
      const f = favsSnap.data();
      if (Array.isArray(f.followedTeams)) result.followedTeams = f.followedTeams as string[];
      if (Array.isArray(f.followedPlayers)) result.followedPlayers = f.followedPlayers as string[];
      if (Array.isArray(f.favoriteCompetitions)) result.favoriteCompetitions = f.favoriteCompetitions as string[];
      if (Array.isArray(f.savedMatches)) result.savedMatches = f.savedMatches as string[];
    }

    if (notifSnap.exists()) {
      const n = notifSnap.data() as Partial<NotificationPrefs>;
      result.notificationPreferences = {
        enabled: Boolean(n.enabled),
        matchStarting: n.matchStarting ?? true,
        goalsAndScores: n.goalsAndScores ?? true,
        halftimeAndFulltime: n.halftimeAndFulltime ?? false,
        teamNews: n.teamNews ?? false,
      };
    }

    return result;
  },

  async saveCloudProfile(uid: string, bundle: PersistedUserBundle): Promise<void> {
    const clients = getFirebaseClients();
    if (!clients) return;

    await Promise.all([
      setDoc(
        doc(clients.db, FIRESTORE_COLLECTIONS.users, uid),
        {
          uid,
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      ),
      setDoc(
        doc(clients.db, FIRESTORE_COLLECTIONS.userPreferences, uid),
        {
          uid,
          theme: bundle.theme,
          timezone: bundle.timezone,
          followedSports: bundle.followedSports,
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      ),
      setDoc(
        doc(clients.db, FIRESTORE_COLLECTIONS.favorites, uid),
        {
          uid,
          followedTeams: bundle.followedTeams,
          followedPlayers: bundle.followedPlayers,
          favoriteCompetitions: bundle.favoriteCompetitions,
          savedMatches: bundle.savedMatches,
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      ),
      setDoc(
        doc(clients.db, FIRESTORE_COLLECTIONS.notificationPreferences, uid),
        {
          uid,
          ...bundle.notificationPreferences,
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      ),
    ]);
  },
};
