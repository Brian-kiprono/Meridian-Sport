import React from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  Ban,
  CalendarClock,
  CheckCircle2,
  Clock,
  Radio,
  Star,
} from 'lucide-react';
import type { DataMode, Match, MatchStatus } from '../../types/sports';
import { usePreferencesStore } from '../../stores/usePreferencesStore';
import { formatLocalDate, formatLocalTime, formatUtcReference } from '../../utils/dateTime';
import { TeamCrest } from '../ui/TeamCrest';

interface MatchCardProps {
  match: Match;
  dataMode?: DataMode;
  compact?: boolean;
}

export function MatchStatusLabel({
  status,
  detail,
  dataMode = 'demo',
}: {
  status: MatchStatus;
  detail: string;
  dataMode?: DataMode;
}) {
  const isDemo = dataMode !== 'live';

  if (status === 'live' || status === 'halftime') {
    const labelPrefix = isDemo ? 'IN PROGRESS (DEMO)' : status === 'halftime' ? 'HT' : 'LIVE';
    const fullText = `${labelPrefix} · ${detail}`;
    return (
      <span
        className="inline-flex items-center gap-1.5 min-w-0 max-w-full text-xs font-semibold text-emerald-700 dark:text-emerald-400"
        title={fullText}
      >
        <Radio className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span className="tabular-nums truncate">{fullText}</span>
      </span>
    );
  }

  if (status === 'completed') {
    const text = detail || 'Full Time';
    return (
      <span className="inline-flex items-center gap-1.5 min-w-0 max-w-full text-xs font-medium text-slate-600 dark:text-slate-400" title={text}>
        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span className="truncate">{text}</span>
      </span>
    );
  }

  if (status === 'delayed' || status === 'postponed') {
    return (
      <span className="inline-flex items-center gap-1.5 min-w-0 max-w-full text-xs font-semibold text-amber-700 dark:text-amber-400" title={detail}>
        <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span className="truncate">{detail}</span>
      </span>
    );
  }

  if (status === 'cancelled') {
    const text = detail || 'Cancelled';
    return (
      <span className="inline-flex items-center gap-1.5 min-w-0 max-w-full text-xs font-semibold text-red-700 dark:text-red-400" title={text}>
        <Ban className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span className="truncate">{text}</span>
      </span>
    );
  }

  const scheduledText = detail || 'Scheduled';
  return (
    <span className="inline-flex items-center gap-1.5 min-w-0 max-w-full text-xs font-medium text-blue-700 dark:text-blue-400" title={scheduledText}>
      <CalendarClock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span className="truncate">{scheduledText}</span>
    </span>
  );
}

export function MatchCard({ match, dataMode = 'demo', compact = false }: MatchCardProps) {
  const timezone = usePreferencesStore((s) => s.timezone);
  const savedMatches = usePreferencesStore((s) => s.savedMatches);
  const toggleSavedMatch = usePreferencesStore((s) => s.toggleSavedMatch);
  const isSaved = savedMatches.includes(match.id);

  const localTime = formatLocalTime(match.kickoffUtc, timezone);
  const localDate = formatLocalDate(match.kickoffUtc, timezone);
  const utcRef = formatUtcReference(match.kickoffUtc);
  const isActive = match.status === 'live' || match.status === 'halftime';

  return (
    <article className="group overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11161F] hover:border-slate-300 dark:hover:border-slate-700 transition-colors flex flex-col">
      {/* Top quiet metadata bar: Row 1 competition + watchlist action, Row 2 status */}
      <div className="px-4 py-2.5 border-b border-slate-100 dark:border-slate-800/80 space-y-1">
        <div className="flex items-center justify-between gap-2 min-w-0">
          <div className="min-w-0 flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
            <span className="font-medium text-slate-700 dark:text-slate-300 truncate">
              {match.competitionName}
            </span>
            <span aria-hidden="true" className="shrink-0">·</span>
            <span className="truncate">{match.round}</span>
          </div>
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              toggleSavedMatch(match.id);
            }}
            aria-label={isSaved ? `Remove ${match.home.name} vs ${match.away.name} from watchlist` : `Save ${match.home.name} vs ${match.away.name} to watchlist`}
            aria-pressed={isSaved}
            className="p-1 -mr-1 rounded-md text-slate-400 hover:text-amber-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
          >
            <Star className={`w-4 h-4 ${isSaved ? 'fill-amber-400 text-amber-400' : ''}`} />
          </button>
        </div>

        <div className="min-w-0 flex items-center">
          <MatchStatusLabel status={match.status} detail={match.statusDetail} dataMode={dataMode} />
        </div>
      </div>

      {/* Sport-specific scoreboard body */}
      <Link
        to={`/matches/${match.id}`}
        className="flex-1 flex flex-col justify-between p-4 min-w-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-500"
      >
        <div className="min-w-0">
          {match.sportId === 'tennis' && match.tennisMeta ? (
            <TennisScoreboard match={match} />
          ) : match.sportId === 'cricket' && match.cricketMeta ? (
            <CricketScoreboard match={match} />
          ) : match.sportId === 'basketball' && match.basketballMeta ? (
            <BasketballScoreboard match={match} compact={compact} />
          ) : (
            <StandardMatchScoreboard
              match={match}
              localTime={localTime}
              localDate={localDate}
              isActive={isActive}
            />
          )}
        </div>

        {/* Bottom context row */}
        <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800/70 flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400 min-w-0">
          <span className="truncate">{match.venue}</span>
          <span className="inline-flex items-center gap-1 font-mono tabular-nums shrink-0" title={`Source timestamp: ${utcRef}`}>
            <Clock className="w-3 h-3 shrink-0" aria-hidden="true" />
            {localDate} · {localTime}
          </span>
        </div>
      </Link>
    </article>
  );
}

function StandardMatchScoreboard({
  match,
  localTime,
  localDate,
  isActive,
}: {
  match: Match;
  localTime: string;
  localDate: string;
  isActive: boolean;
}) {
  const showScore = match.home.score !== null && match.away.score !== null;

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <TeamCrest
            code={match.home.code}
            primaryColor={match.home.primaryColor}
            secondaryColor={match.home.secondaryColor}
            size="sm"
            name={match.home.name}
          />
          <span className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
            {match.home.name}
          </span>
        </div>
        <span
          className={`font-mono text-lg font-semibold tabular-nums ${
            isActive ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-900 dark:text-slate-100'
          }`}
        >
          {showScore ? match.home.score : '—'}
        </span>
      </div>

      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <TeamCrest
            code={match.away.code}
            primaryColor={match.away.primaryColor}
            secondaryColor={match.away.secondaryColor}
            size="sm"
            name={match.away.name}
          />
          <span className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
            {match.away.name}
          </span>
        </div>
        <span
          className={`font-mono text-lg font-semibold tabular-nums ${
            isActive ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-900 dark:text-slate-100'
          }`}
        >
          {showScore ? match.away.score : '—'}
        </span>
      </div>

      {!showScore && (
        <p className="text-xs font-mono text-slate-500 dark:text-slate-400">
          Kickoff {localDate} at {localTime}
        </p>
      )}
      {match.footballMeta?.xg && (
        <p className="text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums">
          xG {match.footballMeta.xg.home.toFixed(2)} – {match.footballMeta.xg.away.toFixed(2)}
        </p>
      )}
    </div>
  );
}

function BasketballScoreboard({ match, compact }: { match: Match; compact: boolean }) {
  const meta = match.basketballMeta!;
  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <TeamCrest
            code={match.home.code}
            primaryColor={match.home.primaryColor}
            secondaryColor={match.home.secondaryColor}
            size="sm"
          />
          <span className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
            {match.home.name}
          </span>
        </div>
        <div className="flex items-center gap-3 font-mono tabular-nums">
          {!compact &&
            meta.periods.map((p) => (
              <span key={p.label} className="hidden sm:inline text-xs text-slate-500 dark:text-slate-400 w-6 text-right">
                {p.home}
              </span>
            ))}
          <span className="text-lg font-semibold text-slate-900 dark:text-slate-100 w-9 text-right">
            {match.home.score ?? '—'}
          </span>
        </div>
      </div>

      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <TeamCrest
            code={match.away.code}
            primaryColor={match.away.primaryColor}
            secondaryColor={match.away.secondaryColor}
            size="sm"
          />
          <span className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
            {match.away.name}
          </span>
        </div>
        <div className="flex items-center gap-3 font-mono tabular-nums">
          {!compact &&
            meta.periods.map((p) => (
              <span key={p.label} className="hidden sm:inline text-xs text-slate-500 dark:text-slate-400 w-6 text-right">
                {p.away}
              </span>
            ))}
          <span className="text-lg font-semibold text-slate-900 dark:text-slate-100 w-9 text-right">
            {match.away.score ?? '—'}
          </span>
        </div>
      </div>
    </div>
  );
}

function TennisScoreboard({ match }: { match: Match }) {
  const meta = match.tennisMeta!;
  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
            {match.home.rankingOrSeed}
          </span>
          <span className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
            {match.home.name}
          </span>
          {meta.serving === 'home' && (
            <span className="text-[11px] font-mono text-emerald-600 dark:text-emerald-400 font-semibold">
              (SRV)
            </span>
          )}
        </div>
        <div className="flex items-center gap-2.5 font-mono tabular-nums text-sm">
          {meta.sets.map((s, idx) => (
            <span key={idx} className="w-4 text-center font-semibold text-slate-800 dark:text-slate-200">
              {s.home}
            </span>
          ))}
          {meta.currentGame && (
            <span className="w-7 text-right text-emerald-600 dark:text-emerald-400 font-semibold">
              {meta.currentGame.home}
            </span>
          )}
        </div>
      </div>

      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
            {match.away.rankingOrSeed}
          </span>
          <span className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
            {match.away.name}
          </span>
          {meta.serving === 'away' && (
            <span className="text-[11px] font-mono text-emerald-600 dark:text-emerald-400 font-semibold">
              (SRV)
            </span>
          )}
        </div>
        <div className="flex items-center gap-2.5 font-mono tabular-nums text-sm">
          {meta.sets.map((s, idx) => (
            <span key={idx} className="w-4 text-center font-semibold text-slate-800 dark:text-slate-200">
              {s.away}
            </span>
          ))}
          {meta.currentGame && (
            <span className="w-7 text-right text-emerald-600 dark:text-emerald-400 font-semibold">
              {meta.currentGame.away}
            </span>
          )}
        </div>
      </div>

      <p className="text-xs text-slate-500 dark:text-slate-400">Surface: {meta.surface}</p>
    </div>
  );
}

function CricketScoreboard({ match }: { match: Match }) {
  const meta = match.cricketMeta!;
  const inn1 = meta.innings[0];
  const inn2 = meta.innings[1];

  return (
    <div className="space-y-2.5">
      {inn1 && (
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <TeamCrest
              code={match.home.code}
              primaryColor={match.home.primaryColor}
              secondaryColor={match.home.secondaryColor}
              size="sm"
            />
            <span className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
              {match.home.name}
            </span>
          </div>
          <span className="font-mono text-sm font-semibold tabular-nums text-slate-900 dark:text-slate-100">
            {inn1.runs}/{inn1.wickets}{' '}
            <span className="text-xs font-normal text-slate-500 dark:text-slate-400">
              ({inn1.overs} ov)
            </span>
          </span>
        </div>
      )}

      {inn2 && (
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <TeamCrest
              code={match.away.code}
              primaryColor={match.away.primaryColor}
              secondaryColor={match.away.secondaryColor}
              size="sm"
            />
            <span className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
              {match.away.name}
            </span>
          </div>
          <span className="font-mono text-sm font-semibold tabular-nums text-emerald-600 dark:text-emerald-400">
            {inn2.runs}/{inn2.wickets}{' '}
            <span className="text-xs font-normal text-slate-500 dark:text-slate-400">
              ({inn2.overs} ov)
            </span>
          </span>
        </div>
      )}

      {meta.statusNote && (
        <p className="text-xs text-slate-600 dark:text-slate-300">{meta.statusNote}</p>
      )}
    </div>
  );
}
