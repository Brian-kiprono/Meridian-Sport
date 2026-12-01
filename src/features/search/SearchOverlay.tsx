import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Clock, Search, X } from 'lucide-react';
import { sportsApiClient } from '../../services/api/sportsApiClient';
import { usePreferencesStore } from '../../stores/usePreferencesStore';
import type { SearchResults } from '../../types/sports';

interface FlatItem {
  category: string;
  label: string;
  sublabel: string;
  to: string;
}

export function SearchOverlay({
  isOpen,
  onClose,
}: {
  isOpen: boolean;
  onClose: () => void;
}) {
  const navigate = useNavigate();
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResults | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);

  const recentSearches = usePreferencesStore((s) => s.recentSearches);
  const addRecentSearch = usePreferencesStore((s) => s.addRecentSearch);
  const clearRecentSearches = usePreferencesStore((s) => s.clearRecentSearches);

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 20);
    } else {
      setQuery('');
      setResults(null);
      setError(null);
      setActiveIndex(0);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const trimmed = query.trim();
    if (!trimmed) {
      setResults(null);
      setLoading(false);
      setError(null);
      return;
    }

    const controller = new AbortController();
    setLoading(true);
    setError(null);

    const timer = setTimeout(async () => {
      try {
        const res = await sportsApiClient.search(trimmed, controller.signal);
        setResults(res.data);
        setActiveIndex(0);
      } catch (err) {
        if ((err as Error).name !== 'AbortError') {
          setError(err instanceof Error ? err.message : 'Search failed.');
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, 220);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query, isOpen]);

  const flatItems = useMemo<FlatItem[]>(() => {
    if (!results) return [];
    const items: FlatItem[] = [];
    results.matches.slice(0, 4).forEach((m) =>
      items.push({
        category: 'Match',
        label: `${m.home.name} vs ${m.away.name}`,
        sublabel: `${m.competitionName} · ${m.statusDetail}`,
        to: `/matches/${m.id}`,
      })
    );
    results.teams.slice(0, 4).forEach((t) =>
      items.push({
        category: 'Team',
        label: t.name,
        sublabel: `${t.country} · ${t.venue}`,
        to: `/teams/${t.id}`,
      })
    );
    results.players.slice(0, 4).forEach((p) =>
      items.push({
        category: 'Player',
        label: p.name,
        sublabel: `${p.teamName} · ${p.position}`,
        to: `/players/${p.id}`,
      })
    );
    results.competitions.slice(0, 3).forEach((c) =>
      items.push({
        category: 'Competition',
        label: c.name,
        sublabel: `${c.country} · ${c.season}`,
        to: `/competitions/${c.id}`,
      })
    );
    results.articles.slice(0, 3).forEach((a) =>
      items.push({
        category: 'Editorial',
        label: a.title,
        sublabel: `${a.sourceName} · ${a.readTimeMinutes} min read`,
        to: `/news/${a.id}`,
      })
    );
    return items;
  }, [results]);

  function openDestination(item: FlatItem) {
    if (query.trim()) addRecentSearch(query.trim());
    onClose();
    navigate(item.to);
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
    } else if (e.key === 'ArrowDown' && flatItems.length > 0) {
      e.preventDefault();
      setActiveIndex((i) => (i + 1) % flatItems.length);
    } else if (e.key === 'ArrowUp' && flatItems.length > 0) {
      e.preventDefault();
      setActiveIndex((i) => (i - 1 + flatItems.length) % flatItems.length);
    } else if (e.key === 'Enter' && flatItems[activeIndex]) {
      e.preventDefault();
      openDestination(flatItems[activeIndex]);
    }
  }

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-16 sm:pt-24 px-4 bg-slate-950/60 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Global sports search"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11161F] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={handleKeyDown}
      >
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-slate-200 dark:border-slate-800">
          <Search className="w-4 h-4 text-slate-400 shrink-0" />
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search teams, players, matches, competitions, or analysis..."
            aria-label="Search teams, players, matches, competitions, or analysis"
            className="flex-1 bg-transparent text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close search"
            className="p-1.5 rounded-md text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-[60vh] overflow-y-auto p-3">
          {!query.trim() && (
            <div className="space-y-4 p-2">
              {recentSearches.length > 0 && (
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                      Recent searches
                    </span>
                    <button
                      type="button"
                      onClick={clearRecentSearches}
                      className="text-xs text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
                    >
                      Clear
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {recentSearches.map((item) => (
                      <button
                        key={item}
                        type="button"
                        onClick={() => setQuery(item)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200"
                      >
                        <Clock className="w-3 h-3 text-slate-400" />
                        {item}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">
                  Suggested queries
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {['Arsenal', 'Saka', 'Sinner', 'Premier League'].map((suggestion) => (
                    <button
                      key={suggestion}
                      type="button"
                      onClick={() => setQuery(suggestion)}
                      className="px-3 py-2 text-left text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/70 text-slate-700 dark:text-slate-200"
                    >
                      {suggestion}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {loading && (
            <div className="p-6 text-center text-sm text-slate-500 dark:text-slate-400">
              Searching sports index...
            </div>
          )}

          {error && (
            <div className="p-4 text-sm text-red-600 dark:text-red-400" role="alert">
              {error}
            </div>
          )}

          {!loading && query.trim() && results && flatItems.length === 0 && (
            <div className="p-8 text-center">
              <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                No matches found for &ldquo;{query.trim()}&rdquo;
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Try searching by club name, player surname, competition, or sport.
              </p>
            </div>
          )}

          {!loading && flatItems.length > 0 && (
            <ul className="space-y-1" role="listbox" aria-label="Search results">
              {flatItems.map((item, idx) => {
                const active = idx === activeIndex;
                return (
                  <li key={`${item.category}-${item.to}`}>
                    <button
                      type="button"
                      role="option"
                      aria-selected={active}
                      onMouseEnter={() => setActiveIndex(idx)}
                      onClick={() => openDestination(item)}
                      className={`w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-lg text-left transition-colors ${
                        active
                          ? 'bg-blue-600/10 text-blue-700 dark:text-blue-300'
                          : 'hover:bg-slate-100 dark:hover:bg-slate-800/70 text-slate-900 dark:text-slate-100'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 text-sm font-medium truncate">
                          <span className="text-xs font-mono text-slate-500 dark:text-slate-400 shrink-0">
                            {item.category}
                          </span>
                          <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">
                            ·
                          </span>
                          <span className="truncate">{item.label}</span>
                        </div>
                        <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                          {item.sublabel}
                        </p>
                      </div>
                      <ArrowRight className="w-4 h-4 shrink-0 text-slate-400" />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div className="px-4 py-2 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 font-mono">
          <span>Use ↑↓ arrows to navigate · Enter to open</span>
          <span>Esc to close</span>
        </div>
      </div>
    </div>
  );
}
