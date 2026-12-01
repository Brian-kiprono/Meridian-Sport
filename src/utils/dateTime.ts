export const SUPPORTED_TIMEZONES: Array<{ value: string; label: string }> = [
  { value: 'auto', label: 'Browser Local Timezone' },
  { value: 'UTC', label: 'UTC (Coordinated Universal Time)' },
  { value: 'Europe/London', label: 'London (GMT / BST)' },
  { value: 'Europe/Paris', label: 'Central European (CET / CEST)' },
  { value: 'America/New_York', label: 'New York (ET)' },
  { value: 'America/Los_Angeles', label: 'Los Angeles (PT)' },
  { value: 'Asia/Tokyo', label: 'Tokyo (JST)' },
  { value: 'Asia/Kolkata', label: 'Mumbai / Delhi (IST)' },
  { value: 'Australia/Sydney', label: 'Sydney (AEST / AEDT)' },
];

export function resolveTimezone(pref: string): string {
  if (!pref || pref === 'auto') {
    try {
      return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
    } catch {
      return 'UTC';
    }
  }
  return pref;
}

export function formatLocalTime(isoUtc: string, timezonePref: string): string {
  const tz = resolveTimezone(timezonePref);
  const date = new Date(isoUtc);
  if (Number.isNaN(date.getTime())) return 'TBD';

  return new Intl.DateTimeFormat(undefined, {
    hour: '2-digit',
    minute: '2-digit',
    timeZone: tz,
    timeZoneName: 'short',
  }).format(date);
}

export function formatLocalDate(isoUtc: string, timezonePref: string): string {
  const tz = resolveTimezone(timezonePref);
  const date = new Date(isoUtc);
  if (Number.isNaN(date.getTime())) return 'TBD';

  return new Intl.DateTimeFormat(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    timeZone: tz,
  }).format(date);
}

export function formatUtcReference(isoUtc: string): string {
  const date = new Date(isoUtc);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('en-GB', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'UTC',
  }).format(date) + ' UTC';
}

export function shiftIsoDate(baseYmd: string, offsetDays: number): string {
  const [y, m, d] = baseYmd.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + offsetDays));
  return dt.toISOString().slice(0, 10);
}

export function todayYmd(): string {
  return new Date().toISOString().slice(0, 10);
}

export function formatDateChipLabel(ymd: string): string {
  const today = todayYmd();
  if (ymd === today) return 'Today';
  if (ymd === shiftIsoDate(today, -1)) return 'Yesterday';
  if (ymd === shiftIsoDate(today, 1)) return 'Tomorrow';

  const [y, m, d] = ymd.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return new Intl.DateTimeFormat(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  }).format(dt);
}
