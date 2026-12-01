import React, { lazy, Suspense, useEffect } from 'react';
import { BrowserRouter, Link, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AppShell } from './components/layout/AppShell';
import { ErrorBoundary } from './components/feedback/ErrorBoundary';
import { LoadingSkeleton } from './components/feedback/StateViews';
import { authService } from './services/auth/authService';
import { usePreferencesStore } from './stores/usePreferencesStore';

const HomePage = lazy(() => import('./features/home/HomePage'));
const LiveScoresPage = lazy(() => import('./features/live-scores/LiveScoresPage'));
const MatchCenterPage = lazy(() => import('./features/matches/MatchCenterPage'));
const FixturesPage = lazy(() => import('./features/fixtures/FixturesPage'));
const StandingsPage = lazy(() => import('./features/standings/StandingsPage'));
const TeamProfilePage = lazy(() => import('./features/teams/TeamProfilePage'));
const PlayerProfilePage = lazy(() => import('./features/players/PlayerProfilePage'));
const CompetitionsPage = lazy(() => import('./features/competitions/CompetitionsPage'));
const AnalyticsPage = lazy(() => import('./features/analytics/AnalyticsPage'));
const NewsPage = lazy(() => import('./features/news/NewsPage'));
const FavoritesPage = lazy(() => import('./features/favorites/FavoritesPage'));
const SettingsPage = lazy(() => import('./features/settings/SettingsPage'));
const AuthPage = lazy(() => import('./features/authentication/AuthPage'));

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 25_000,
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

function NotFoundPage() {
  return (
    <div className="max-w-lg mx-auto my-12 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11161F] p-8 text-center space-y-3">
      <p className="font-mono text-xs text-slate-500 dark:text-slate-400">404</p>
      <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
        Page not found
      </h1>
      <p className="text-sm text-slate-600 dark:text-slate-400">
        The requested route does not exist or may have moved.
      </p>
      <Link
        to="/"
        className="inline-block mt-2 px-4 py-2 text-sm font-medium rounded-lg bg-blue-600 text-white hover:bg-blue-700"
      >
        Return to Overview
      </Link>
    </div>
  );
}

export default function App() {
  useEffect(() => {
    const unsubscribe = authService.subscribe((user) => {
      void usePreferencesStore.getState().setAuthUser(user);
    });
    return () => unsubscribe();
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <AppShell>
          <ErrorBoundary>
            <Suspense fallback={<LoadingSkeleton rows={5} />}>
              <Routes>
                <Route path="/" element={<HomePage />} />
                <Route path="/scores" element={<LiveScoresPage />} />
                <Route path="/matches/:id" element={<MatchCenterPage />} />
                <Route path="/fixtures" element={<FixturesPage />} />
                <Route path="/standings" element={<StandingsPage />} />
                <Route path="/teams/:id" element={<TeamProfilePage />} />
                <Route path="/players/:id" element={<PlayerProfilePage />} />
                <Route path="/competitions" element={<CompetitionsPage />} />
                <Route path="/competitions/:id" element={<CompetitionsPage />} />
                <Route path="/analytics" element={<AnalyticsPage />} />
                <Route path="/news" element={<NewsPage />} />
                <Route path="/news/:id" element={<NewsPage />} />
                <Route path="/favorites" element={<FavoritesPage />} />
                <Route path="/settings" element={<SettingsPage />} />
                <Route path="/auth" element={<AuthPage />} />
                <Route path="*" element={<NotFoundPage />} />
              </Routes>
            </Suspense>
          </ErrorBoundary>
        </AppShell>
      </BrowserRouter>
    </QueryClientProvider>
  );
}
