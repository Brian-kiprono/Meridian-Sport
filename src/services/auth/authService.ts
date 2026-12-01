import {
  createUserWithEmailAndPassword,
  deleteUser,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import { getFirebaseClients, isFirebaseConfigured } from '../firebase/firebaseApp';

export interface AuthUserProfile {
  uid: string;
  email: string | null;
  displayName: string | null;
  emailVerified: boolean;
  isGuest: boolean;
}

export interface AuthProviderAdapter {
  readonly isConfigured: boolean;
  readonly providerName: string;
  subscribe(listener: (user: AuthUserProfile | null) => void): () => void;
  signIn(email: string, password: string): Promise<AuthUserProfile>;
  register(email: string, password: string, displayName: string): Promise<AuthUserProfile>;
  signOut(): Promise<void>;
  sendPasswordReset(email: string): Promise<void>;
  resendVerificationEmail(): Promise<void>;
  deleteAccount(): Promise<void>;
}

function mapFirebaseUser(user: User): AuthUserProfile {
  return {
    uid: user.uid,
    email: user.email,
    displayName: user.displayName,
    emailVerified: user.emailVerified,
    isGuest: false,
  };
}

class FirebaseAuthAdapter implements AuthProviderAdapter {
  readonly isConfigured = true;
  readonly providerName = 'Firebase Authentication';

  subscribe(listener: (user: AuthUserProfile | null) => void): () => void {
    const clients = getFirebaseClients();
    if (!clients) {
      listener(null);
      return () => undefined;
    }
    return onAuthStateChanged(clients.auth, (fbUser) => {
      listener(fbUser ? mapFirebaseUser(fbUser) : null);
    });
  }

  async signIn(email: string, password: string): Promise<AuthUserProfile> {
    const clients = getFirebaseClients();
    if (!clients) throw new Error('Firebase Authentication is not configured.');
    const cred = await signInWithEmailAndPassword(clients.auth, email, password);
    return mapFirebaseUser(cred.user);
  }

  async register(email: string, password: string, displayName: string): Promise<AuthUserProfile> {
    const clients = getFirebaseClients();
    if (!clients) throw new Error('Firebase Authentication is not configured.');
    const cred = await createUserWithEmailAndPassword(clients.auth, email, password);
    if (displayName.trim()) {
      await updateProfile(cred.user, { displayName: displayName.trim() });
    }
    await sendEmailVerification(cred.user);
    return mapFirebaseUser(cred.user);
  }

  async signOut(): Promise<void> {
    const clients = getFirebaseClients();
    if (!clients) return;
    await signOut(clients.auth);
  }

  async sendPasswordReset(email: string): Promise<void> {
    const clients = getFirebaseClients();
    if (!clients) throw new Error('Firebase Authentication is not configured.');
    await sendPasswordResetEmail(clients.auth, email);
  }

  async resendVerificationEmail(): Promise<void> {
    const clients = getFirebaseClients();
    if (!clients?.auth.currentUser) throw new Error('No authenticated user session.');
    await sendEmailVerification(clients.auth.currentUser);
  }

  async deleteAccount(): Promise<void> {
    const clients = getFirebaseClients();
    if (!clients?.auth.currentUser) throw new Error('No authenticated user session.');
    await deleteUser(clients.auth.currentUser);
  }
}

class UnconfiguredGuestAuthAdapter implements AuthProviderAdapter {
  readonly isConfigured = false;
  readonly providerName = 'Guest Session (Firebase Auth Not Configured)';

  subscribe(listener: (user: AuthUserProfile | null) => void): () => void {
    listener(null);
    return () => undefined;
  }

  async signIn(): Promise<AuthUserProfile> {
    throw new Error('Firebase Authentication credentials (VITE_FIREBASE_*) are not configured.');
  }

  async register(): Promise<AuthUserProfile> {
    throw new Error('Firebase Authentication credentials (VITE_FIREBASE_*) are not configured.');
  }

  async signOut(): Promise<void> {
    return;
  }

  async sendPasswordReset(): Promise<void> {
    throw new Error('Password reset requires Firebase Authentication configuration.');
  }

  async resendVerificationEmail(): Promise<void> {
    throw new Error('Email verification requires Firebase Authentication configuration.');
  }

  async deleteAccount(): Promise<void> {
    throw new Error('Account deletion requires an active Firebase account.');
  }
}

export const authService: AuthProviderAdapter = isFirebaseConfigured()
  ? new FirebaseAuthAdapter()
  : new UnconfiguredGuestAuthAdapter();
