import React, { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, ExternalLink } from 'lucide-react';
import { sportsApiClient } from '../../services/api/sportsApiClient';
import { usePreferencesStore } from '../../stores/usePreferencesStore';
import { useDocumentHead } from '../../hooks/useDocumentHead';
import { DataModeBanner, EmptyState, ErrorState, LoadingSkeleton } from '../../components/feedback/StateViews';
import { formatLocalDate } from '../../utils/dateTime';
import { sanitizeExternalUrl } from '../../utils/safeUrl';
import type { SportId } from '../../types/sports';

export default function NewsPage() {
  const { id } = useParams<{ id?: string }>();
  const [sportFilter, setSportFilter] = useState<'all' | SportId>('all');
  const timezone = usePreferencesStore((s) => s.timezone);

  const newsQuery = useQuery({
    queryKey: ['news', id ? 'all' : sportFilter],
    queryFn: ({ signal }) =>
      sportsApiClient.getNews(
        id || sportFilter === 'all' ? {} : { sport: sportFilter },
        signal
      ),
  });

  const articles = newsQuery.data?.data ?? [];
  const activeArticle = id ? articles.find((a) => a.id === id) : undefined;

  useDocumentHead(
    activeArticle ? activeArticle.title : 'Sports Editorial & Analysis',
    activeArticle ? activeArticle.summary : 'Original tactical analysis, match reports, and editorial coverage.'
  );

  if (id) {
    if (newsQuery.isLoading) return <LoadingSkeleton rows={4} />;
    if (!activeArticle) {
      return (
        <div className="space-y-4">
          <Link to="/news" className="inline-flex items-center gap-1.5 text-sm text-blue-600 dark:text-blue-400 hover:underline">
            <ArrowLeft className="w-4 h-4" />
            All Editorial Stories
          </Link>
          <ErrorState title="Article not found" message="The requested editorial story could not be located." />
        </div>
      );
    }

    const safeLink = sanitizeExternalUrl(activeArticle.originalUrl);

    return (
      <article className="max-w-3xl mx-auto space-y-6">
        <Link to="/news" className="inline-flex items-center gap-1.5 text-sm text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white">
          <ArrowLeft className="w-4 h-4" />
          Back to Editorial
        </Link>

        <header className="space-y-3">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {activeArticle.competitionName ?? activeArticle.sportId} · {activeArticle.readTimeMinutes} min read ·{' '}
            {formatLocalDate(activeArticle.publishedAt, timezone)}
          </p>
          <h1 className="font-display text-2xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-white text-balance">
            {activeArticle.title}
          </h1>
          <p className="text-base text-slate-600 dark:text-slate-300 leading-relaxed">
            {activeArticle.summary}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            By <span className="font-semibold text-slate-700 dark:text-slate-200">{activeArticle.author}</span> ·{' '}
            {activeArticle.sourceName}
          </p>
        </header>

        {activeArticle.imageUrl && (
          <div className="rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 aspect-[16/9]">
            <img
              src={activeArticle.imageUrl}
              alt={activeArticle.imageAlt}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
        )}

        <div className="space-y-4 text-base leading-relaxed text-slate-800 dark:text-slate-200 max-w-[70ch]">
          {activeArticle.bodyParagraphs.map((para, i) => (
            <p key={i}>{para}</p>
          ))}
        </div>

        {safeLink && (
          <div className="pt-4 border-t border-slate-200 dark:border-slate-800">
            <a
              href={safeLink}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-blue-600 dark:text-blue-400 hover:underline"
            >
              Read original attribution source
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        )}

        <section className="pt-6 border-t border-slate-200 dark:border-slate-800 space-y-3">
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">Related Stories</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {articles
              .filter((a) => a.id !== activeArticle.id)
              .slice(0, 2)
              .map((rel) => (
                <Link
                  key={rel.id}
                  to={`/news/${rel.id}`}
                  className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11161F] p-4 hover:border-blue-500/40"
                >
                  <p className="text-xs text-slate-500 dark:text-slate-400">{rel.competitionName}</p>
                  <h3 className="mt-1 text-sm font-semibold text-slate-900 dark:text-white">{rel.title}</h3>
                </Link>
              ))}
          </div>
        </section>
      </article>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
            Sports Editorial &amp; Analysis
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Tactical briefings, analytics features, and tournament coverage.
          </p>
        </div>

        <select
          aria-label="Filter editorial by sport"
          value={sportFilter}
          onChange={(e) => setSportFilter(e.target.value as 'all' | SportId)}
          className="px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11161F] text-slate-800 dark:text-slate-200"
        >
          <option value="all">All Sports</option>
          <option value="football">Football</option>
          <option value="basketball">Basketball</option>
          <option value="tennis">Tennis</option>
          <option value="cricket">Cricket</option>
        </select>
      </div>

      {newsQuery.data && (
        <DataModeBanner
          mode={newsQuery.data.meta.mode}
          provider={newsQuery.data.meta.provider}
          fallbackReason={newsQuery.data.meta.fallbackReason}
          fetchedAt={newsQuery.data.meta.fetchedAt}
        />
      )}

      {newsQuery.isLoading ? (
        <LoadingSkeleton rows={4} />
      ) : articles.length === 0 ? (
        <EmptyState
          title="No editorial articles found"
          description="Select another sport category or check back when a news feed is connected."
          actionLabel="Show all stories"
          onAction={() => setSportFilter('all')}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {articles.map((art) => (
            <Link
              key={art.id}
              to={`/news/${art.id}`}
              className="group rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11161F] overflow-hidden flex flex-col"
            >
              {art.imageUrl && (
                <div className="aspect-[16/10] w-full overflow-hidden bg-slate-200 dark:bg-slate-800">
                  <img
                    src={art.imageUrl}
                    alt={art.imageAlt}
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-200"
                  />
                </div>
              )}
              <div className="p-5 flex-1 flex flex-col justify-between gap-3">
                <div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {art.competitionName ?? art.sportId} · {art.readTimeMinutes} min read
                  </p>
                  <h2 className="mt-1.5 font-display text-lg font-semibold text-slate-900 dark:text-white group-hover:text-blue-600 dark:group-hover:text-blue-400">
                    {art.title}
                  </h2>
                  <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">{art.summary}</p>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  By {art.author} · {art.sourceName}
                </p>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
