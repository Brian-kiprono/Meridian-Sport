import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Bell, Check, Database, Globe, Moon, Sun, Trash2 } from 'lucide-react';
import { sportsApiClient } from '../../services/api/sportsApiClient';
import {
  dispatchLocalMatchAlert,
  getBrowserNotificationPermission,
  requestNotificationPermissionExplicitly,
} from '../../services/notifications/notificationService';
import { usePreferencesStore } from '../../stores/usePreferencesStore';
import { useDocumentHead } from '../../hooks/useDocumentHead';
import { SUPPORTED_TIMEZONES } from '../../utils/dateTime';
import type { SportId } from '../../types/sports';

const ALL_SPORTS: Array<{ id: SportId; label: string }> = [
  { id: 'football', label: 'Football' },
  { id: 'basketball', label: 'Basketball' },
  { id: 'tennis', label: 'Tennis' },
  { id: 'cricket', label: 'Cricket' },
  { id: 'rugby', label: 'Rugby' },
  { id: 'american-football', label: 'American Football' },
];

export default function SettingsPage() {
  useDocumentHead('Settings & Data Diagnostics', 'Configure appearance, timezone, notifications, and inspect sports provider status.');

  const {
    theme,
    setTheme,
    timezone,
    setTimezone,
    followedSports,
    toggleFollowedSport,
    notificationPreferences,
    updateNotificationPreferences,
    resetLocalPreferences,
  } = usePreferencesStore();

  const [permState, setPermState] = useState(getBrowserNotificationPermission());
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const healthQuery = useQuery({
    queryKey: ['provider-health'],
    queryFn: ({ signal }) => sportsApiClient.getHealth(signal),
  });

  async function handleEnableNotifications() {
    if (!notificationPreferences.enabled) {
      const res = await requestNotificationPermissionExplicitly();
      setPermState(res);
      if (res === 'granted') {
        updateNotificationPreferences({ enabled: true });
        setStatusMessage('Browser alerts enabled. You can customize event triggers below.');
      } else if (res === 'unsupported') {
        setStatusMessage('This browser environment does not support the Web Notification API.');
      } else {
        setStatusMessage('Notification permission was declined in your browser settings.');
      }
    } else {
      updateNotificationPreferences({ enabled: false });
      setStatusMessage('Match alerts disabled.');
    }
  }

  return (
    <div className="max-w-4xl space-y-8">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
          Settings &amp; Platform Configuration
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Customize display theme, international timezone, alert preferences, and inspect server data providers.
        </p>
      </div>

      {/* Appearance & Timezone */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11161F] p-6 space-y-5">
        <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
          Appearance &amp; Localization
        </h2>

        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-sm font-medium text-slate-900 dark:text-white">Interface Theme</p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Dark-first high-contrast workspace or clean daylight mode.
            </p>
          </div>
          <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setTheme('dark')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium ${
                theme === 'dark'
                  ? 'bg-slate-800 text-white'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              <Moon className="w-3.5 h-3.5" />
              Dark
            </button>
            <button
              type="button"
              onClick={() => setTheme('light')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium ${
                theme === 'light'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              <Sun className="w-3.5 h-3.5" />
              Light
            </button>
          </div>
        </div>

        <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Globe className="w-4 h-4 text-blue-500" />
            <div>
              <p className="text-sm font-medium text-slate-900 dark:text-white">Match Kickoff Timezone</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                All source UTC timestamps are converted dynamically to this timezone.
              </p>
            </div>
          </div>
          <select
            aria-label="Select timezone"
            value={timezone}
            onChange={(e) => setTimezone(e.target.value)}
            className="px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100"
          >
            {SUPPORTED_TIMEZONES.map((tz) => (
              <option key={tz.value} value={tz.value}>
                {tz.label}
              </option>
            ))}
          </select>
        </div>
      </section>

      {/* Sports Preferences */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11161F] p-6 space-y-4">
        <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
          Followed Sports
        </h2>
        <div className="flex flex-wrap gap-2">
          {ALL_SPORTS.map((sport) => {
            const active = followedSports.includes(sport.id);
            return (
              <button
                key={sport.id}
                type="button"
                onClick={() => toggleFollowedSport(sport.id)}
                aria-pressed={active}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium border transition-colors ${
                  active
                    ? 'bg-blue-600 border-blue-600 text-white'
                    : 'border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
                }`}
              >
                {active && <Check className="w-3.5 h-3.5" />}
                {sport.label}
              </button>
            );
          })}
        </div>
      </section>

      {/* Notifications & Alerts */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11161F] p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-2.5">
            <Bell className="w-4 h-4 text-blue-500 mt-1" />
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                Notifications &amp; Match Alerts
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Permission state: <span className="font-mono">{permState}</span> · Browser permission is requested only when you opt in.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => void handleEnableNotifications()}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors ${
              notificationPreferences.enabled
                ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                : 'bg-blue-600 text-white hover:bg-blue-700'
            }`}
          >
            {notificationPreferences.enabled ? 'Alerts Enabled' : 'Enable Browser Alerts'}
          </button>
        </div>

        {statusMessage && (
          <p className="text-xs text-blue-600 dark:text-blue-400" role="status">
            {statusMessage}
          </p>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
          {(
            [
              ['matchStarting', 'Match starting alerts'],
              ['goalsAndScores', 'Goals & key scoring plays'],
              ['halftimeAndFulltime', 'Half-time & full-time summaries'],
              ['teamNews', 'Followed team editorial updates'],
            ] as const
          ).map(([key, label]) => (
            <label
              key={key}
              className="flex items-center justify-between px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-800 text-xs cursor-pointer"
            >
              <span className="text-slate-700 dark:text-slate-200">{label}</span>
              <input
                type="checkbox"
                checked={notificationPreferences[key]}
                onChange={(e) => updateNotificationPreferences({ [key]: e.target.checked })}
                className="accent-blue-600 w-4 h-4"
              />
            </label>
          ))}
        </div>

        {notificationPreferences.enabled && permState === 'granted' && (
          <button
            type="button"
            onClick={() => dispatchLocalMatchAlert('Meridian Sport Alert', 'Local browser alert test verified.')}
            className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline"
          >
            Send test browser notification
          </button>
        )}
      </section>

      {/* Sports Data Provider Status */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11161F] p-6 space-y-4">
        <div className="flex items-center gap-2">
          <Database className="w-4 h-4 text-blue-500" />
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            Sports Data Provider Architecture Status
          </h2>
        </div>

        {healthQuery.data && (
          <div className="space-y-3">
            <p className="text-xs text-slate-600 dark:text-slate-300">
              Configured Mode: <span className="font-mono font-semibold">{healthQuery.data.configuredMode}</span> ·
              Active Mode: <span className="font-mono font-semibold">{healthQuery.data.activeMode}</span> ·
              Active Provider: <span className="font-semibold">{healthQuery.data.activeProvider}</span>
            </p>
            <div className="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-lg">
              {healthQuery.data.providers.map((p) => (
                <div key={p.id} className="px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div>
                    <p className="font-semibold text-slate-900 dark:text-white">{p.name}</p>
                    <p className="text-slate-500 dark:text-slate-400">{p.notes}</p>
                  </div>
                  <span
                    className={`font-mono font-semibold ${
                      p.configured ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {p.configured ? 'Configured' : 'Awaiting Server Key'}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Local Data Management */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11161F] p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            Local Privacy &amp; Storage
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Clear locally cached guest favorites, recent searches, and theme preferences.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            resetLocalPreferences();
            setStatusMessage('Local guest preferences reset to defaults.');
          }}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium border border-red-300 dark:border-red-900 text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30"
        >
          <Trash2 className="w-3.5 h-3.5" />
          Reset Local Data
        </button>
      </section>
    </div>
  );
}
