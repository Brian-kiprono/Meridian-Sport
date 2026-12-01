import { useEffect, useState } from 'react';

export interface RealtimeConnectionState {
  isDocumentVisible: boolean;
  isOnline: boolean;
  lastSyncedAt: string | null;
  consecutiveErrors: number;
  isStale: boolean;
}

export function getAdaptivePollingIntervalMs(options: {
  hasLiveMatches: boolean;
  isDocumentVisible: boolean;
  isOnline: boolean;
  consecutiveErrors: number;
}): number | false {
  if (!options.isOnline || !options.isDocumentVisible) {
    return false;
  }

  const base = options.hasLiveMatches ? 20_000 : 90_000;
  if (options.consecutiveErrors <= 0) return base;

  // Exponential backoff capped at 5 minutes
  const backoff = Math.min(300_000, base * Math.pow(2, Math.min(options.consecutiveErrors, 4)));
  return backoff;
}

export function useRealtimeStatus(lastFetchedIso?: string | null, hasError = false) {
  const [isDocumentVisible, setIsDocumentVisible] = useState(
    typeof document !== 'undefined' ? document.visibilityState === 'visible' : true
  );
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [consecutiveErrors, setConsecutiveErrors] = useState(0);

  useEffect(() => {
    const onVis = () => setIsDocumentVisible(document.visibilityState === 'visible');
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);

    document.addEventListener('visibilitychange', onVis);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      document.removeEventListener('visibilitychange', onVis);
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  useEffect(() => {
    if (hasError) {
      setConsecutiveErrors((c) => Math.min(c + 1, 6));
    } else if (lastFetchedIso) {
      setConsecutiveErrors(0);
    }
  }, [hasError, lastFetchedIso]);

  const isStale = !isOnline || consecutiveErrors > 0;

  return {
    isDocumentVisible,
    isOnline,
    consecutiveErrors,
    isStale,
    lastSyncedAt: lastFetchedIso ?? null,
  };
}
