import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, CheckCircle2, Lock, LogOut, ShieldCheck } from 'lucide-react';
import { authService } from '../../services/auth/authService';
import { usePreferencesStore } from '../../stores/usePreferencesStore';
import { useDocumentHead } from '../../hooks/useDocumentHead';

type AuthMode = 'signin' | 'register' | 'reset';

export default function AuthPage() {
  useDocumentHead('Account & Authentication', 'Optional Firebase account sign-in for cross-device watchlist synchronization.');

  const authUser = usePreferencesStore((s) => s.authUser);
  const [mode, setMode] = useState<AuthMode>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'error' | 'success'; text: string } | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setFeedback(null);

    try {
      if (mode === 'signin') {
        await authService.signIn(email, password);
        setFeedback({ type: 'success', text: 'Signed in successfully.' });
      } else if (mode === 'register') {
        await authService.register(email, password, displayName);
        setFeedback({ type: 'success', text: 'Account created. Verification email dispatched.' });
      } else {
        await authService.sendPasswordReset(email);
        setFeedback({ type: 'success', text: 'Password reset instructions sent if an account exists.' });
      }
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Authentication request failed.',
      });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="max-w-lg mx-auto space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
          Account &amp; Sync
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Optional account synchronization. Public scores, standings, and analytics never require registration.
        </p>
      </div>

      {!authService.isConfigured && (
        <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-5 space-y-2 text-xs text-amber-900 dark:text-amber-200">
          <div className="flex items-center gap-2 font-semibold text-sm">
            <Lock className="w-4 h-4" />
            <span>Guest Experience Active · Firebase Auth Not Configured</span>
          </div>
          <p className="leading-relaxed">
            No <code className="font-mono">VITE_FIREBASE_*</code> credentials are configured in this environment. Rather than simulating fake login, Meridian Sport operates transparently in Guest Mode using local browser storage for your watchlist and settings.
          </p>
          <p>
            To activate real Firebase Authentication and Firestore sync, configure the Firebase client environment variables documented in <code className="font-mono">.env.example</code>.
          </p>
          <div className="pt-1">
            <Link to="/favorites" className="font-semibold underline">
              Continue to Guest Watchlist →
            </Link>
          </div>
        </div>
      )}

      {authUser ? (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11161F] p-6 space-y-4">
          <div className="flex items-center gap-3">
            <ShieldCheck className="w-5 h-5 text-emerald-500" />
            <div>
              <p className="text-sm font-semibold text-slate-900 dark:text-white">
                {authUser.displayName || authUser.email}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {authUser.email} · {authUser.emailVerified ? 'Verified email' : 'Email verification pending'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-3 pt-2">
            {!authUser.emailVerified && (
              <button
                type="button"
                onClick={() => void authService.resendVerificationEmail()}
                className="px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700"
              >
                Resend Verification Email
              </button>
            )}
            <button
              type="button"
              onClick={() => void authService.signOut()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg bg-slate-900 dark:bg-slate-800 text-white"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign Out
            </button>
          </div>
        </div>
      ) : (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11161F] p-6 space-y-5">
          <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            {(
              [
                ['signin', 'Sign In'],
                ['register', 'Register'],
                ['reset', 'Reset Password'],
              ] as const
            ).map(([m, label]) => (
              <button
                key={m}
                type="button"
                onClick={() => {
                  setMode(m);
                  setFeedback(null);
                }}
                className={`flex-1 py-1.5 text-xs font-medium rounded-md transition-colors ${
                  mode === m
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && (
              <div>
                <label htmlFor="auth-name" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Display Name
                </label>
                <input
                  id="auth-name"
                  type="text"
                  required
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900"
                />
              </div>
            )}

            <div>
              <label htmlFor="auth-email" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Email Address
              </label>
              <input
                id="auth-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900"
              />
            </div>

            {mode !== 'reset' && (
              <div>
                <label htmlFor="auth-password" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Password
                </label>
                <input
                  id="auth-password"
                  type="password"
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900"
                />
              </div>
            )}

            {feedback && (
              <div
                role="alert"
                className={`flex items-start gap-2 text-xs p-3 rounded-lg ${
                  feedback.type === 'error'
                    ? 'bg-red-500/10 text-red-700 dark:text-red-300'
                    : 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                }`}
              >
                {feedback.type === 'error' ? (
                  <AlertCircle className="w-4 h-4 shrink-0" />
                ) : (
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                )}
                <span>{feedback.text}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={busy || !authService.isConfigured}
              className="w-full py-2.5 text-sm font-semibold rounded-lg bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50 transition-colors"
            >
              {busy
                ? 'Processing...'
                : !authService.isConfigured
                  ? 'Requires Firebase Configuration'
                  : mode === 'signin'
                    ? 'Sign In'
                    : mode === 'register'
                      ? 'Create Account'
                      : 'Send Reset Link'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
