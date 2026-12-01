import React from 'react';
import { AlertCircle, Database, RefreshCw, ShieldAlert } from 'lucide-react';
import type { DataMode } from '../../types/sports';
import { formatLocalTime } from '../../utils/dateTime';
import { usePreferencesStore } from '../../stores/usePreferencesStore';

export function LoadingSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <div className="space-y-3" aria-busy="true" aria-label="Loading content">
      {Array.from({ length: rows }).map((_, i) => (
        <div
          key={i}
          className="h-20 rounded-xl bg-slate-200/70 dark:bg-slate-800/50 animate-pulse border border-slate-200/80 dark:border-slate-800"
        />
      ))}
    </div>
  );
}

export function EmptyState({
  title,
  description,
  actionLabel,
  onAction,
}: {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11161F] p-8 text-center">
      <p className="text-base font-semibold text-slate-900 dark:text-slate-100">{title}</p>
      <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400 max-w-md mx-auto">{description}</p>
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="mt-4 inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg bg-blue-600 text-white hover:bg-blue-700 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}

export function ErrorState({
  title = 'Unable to load sports data',
  message,
  onRetry,
}: {
  title?: string;
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div
      role="alert"
      className="rounded-xl border border-red-300/70 dark:border-red-900/60 bg-red-50/70 dark:bg-red-950/20 p-6"
    >
      <div className="flex items-start gap-3">
        <AlertCircle className="w-5 h-5 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
        <div className="flex-1">
          <h3 className="text-sm font-semibold text-red-900 dark:text-red-200">{title}</h3>
          <p className="mt-1 text-sm text-red-800/90 dark:text-red-300/90">{message}</p>
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="mt-3 inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md bg-red-600 text-white hover:bg-red-700 transition-colors"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Retry request
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export function DataModeBanner({
  mode,
  provider,
  fallbackReason,
  fetchedAt,
  isStale,
  onRefresh,
  isRefreshing,
}: {
  mode: DataMode;
  provider: string;
  fallbackReason?: string;
  fetchedAt?: string;
  isStale?: boolean;
  onRefresh?: () => void;
  isRefreshing?: boolean;
}) {
  const timezone = usePreferencesStore((s) => s.timezone);

  const isLive = mode === 'live';
  const isFallback = mode === 'fallback';

  return (
    <div
      className={`rounded-xl border px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs ${
        isLive
          ? 'border-emerald-500/30 bg-emerald-500/5 text-slate-700 dark:text-slate-200'
          : isFallback
            ? 'border-amber-500/40 bg-amber-500/10 text-amber-900 dark:text-amber-200'
            : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11161F] text-slate-600 dark:text-slate-300'
      }`}
    >
      <div className="flex flex-wrap items-center gap-2.5">
        {isFallback ? (
          <ShieldAlert className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
        ) : (
          <Database className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
        )}
        <span className="font-semibold tracking-tight text-slate-900 dark:text-slate-100">
          {isLive ? 'LIVE FEED' : isFallback ? 'DEMO FALLBACK' : 'DEMO DATA'}
        </span>
        <span aria-hidden="true">·</span>
        <span>
          {isLive
            ? `Connected provider: ${provider}`
            : fallbackReason ??
              'Sample multi-sport dataset active. Simulated in-progress scores are clearly labelled and not live feeds.'}
        </span>
      </div>

      <div className="flex items-center gap-3 shrink-0 font-mono text-[11px]">
        {isStale && (
          <span className="text-amber-600 dark:text-amber-400 font-semibold">
            Connection paused · Showing cached data
          </span>
        )}
        {fetchedAt && (
          <span className="text-slate-500 dark:text-slate-400">
            Synced {formatLocalTime(fetchedAt, timezone)}
          </span>
        )}
        {onRefresh && (
          <button
            type="button"
            onClick={onRefresh}
            disabled={isRefreshing}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 transition-colors disabled:opacity-50 whitespace-nowrap"
          >
            <RefreshCw className={`w-3 h-3 ${isRefreshing ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        )}
      </div>
    </div>
  );
}
