import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowUp, Download, Heart, Radio, Rss } from 'lucide-react';
import styles from './page.module.css';
import { NewsFeed } from '@/components/news/NewsFeed';
import { getNewsFeed, getTrendingModels } from '@/lib/news/fetch';
import { NEWS_CATEGORY_LABELS } from '@/lib/news/sources';

// Rebuilt in the background at most every 30 minutes (ISR).
export const revalidate = 1800;

export const metadata: Metadata = {
  title: 'AI News — Daily from labs, researchers & press',
  description:
    'A live, auto-updating feed of AI news from frontier labs, arXiv and Hugging Face papers, major news outlets, and leading researchers. Refreshed every 30 minutes.',
};

function compact(n: number) {
  return Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 }).format(n);
}

export default async function NewsPage() {
  const [feed, trending] = await Promise.all([getNewsFeed(), getTrendingModels(10)]);

  const topPapers = feed.items
    .filter((i) => i.sourceId === 'hf-papers' && (i.upvotes ?? 0) > 0)
    .sort((a, b) => (b.upvotes ?? 0) - (a.upvotes ?? 0))
    .slice(0, 6);

  const liveSources = feed.sources.filter((s) => s.ok && s.count > 0).length;
  const last24h = feed.items.filter((i) => Date.now() - new Date(i.publishedAt).getTime() < 86_400_000).length;
  const updated = new Date(feed.fetchedAt);

  return (
    <div className={styles.page}>
      <div className="container">
        <header className={styles.header}>
          <p className={styles.eyebrow}>
            <span className={styles.live_dot} aria-hidden="true" />
            Live · refreshed every 30 minutes
          </p>
          <h1 className={styles.title}>AI Daily</h1>
          <p className={styles.subtitle}>
            One place for everything happening in AI: announcements from frontier labs, new papers,
            coverage from the press, and notes from the researchers building it.
          </p>
          <dl className={styles.stats}>
            <div><dt>Stories</dt><dd>{feed.items.length}</dd></div>
            <div><dt>Last 24h</dt><dd>{last24h}</dd></div>
            <div><dt>Sources live</dt><dd>{liveSources}/{feed.sources.length}</dd></div>
            <div>
              <dt>Updated</dt>
              <dd>
                <time dateTime={feed.fetchedAt}>
                  {updated.toUTCString().slice(5, 22)} UTC
                </time>
              </dd>
            </div>
          </dl>
        </header>

        <div className={styles.layout}>
          <NewsFeed items={feed.items} sources={feed.sources} />

          <aside className={styles.sidebar} aria-label="Trending">
            {topPapers.length > 0 && (
              <section className={styles.panel}>
                <h2 className={styles.panel__title}>Top papers today</h2>
                <ol className={styles.ranked}>
                  {topPapers.map((p) => (
                    <li key={p.id}>
                      <a href={p.url} target="_blank" rel="noopener noreferrer">{p.title}</a>
                      <span className={styles.ranked__meta}>
                        <ArrowUp size={11} aria-hidden="true" /> {p.upvotes} upvotes
                      </span>
                    </li>
                  ))}
                </ol>
              </section>
            )}

            {trending.length > 0 && (
              <section className={styles.panel}>
                <h2 className={styles.panel__title}>Trending models on Hugging Face</h2>
                <ol className={styles.ranked}>
                  {trending.map((m) => (
                    <li key={m.id}>
                      <a href={`https://huggingface.co/${m.id}`} target="_blank" rel="noopener noreferrer">
                        <span className={styles.model_author}>{m.author}{m.author && '/'}</span>{m.name}
                      </a>
                      <span className={styles.ranked__meta}>
                        {m.task && <span className={styles.task}>{m.task}</span>}
                        <Heart size={11} aria-hidden="true" /> {compact(m.likes)}
                        <Download size={11} aria-hidden="true" /> {compact(m.downloads)}
                      </span>
                    </li>
                  ))}
                </ol>
              </section>
            )}

            <section className={styles.panel}>
              <h2 className={styles.panel__title}>
                <Radio size={12} aria-hidden="true" /> Sources
              </h2>
              {(['lab', 'research', 'media', 'community'] as const).map((cat) => (
                <div key={cat} className={styles.source_group}>
                  <p className={styles.source_group__label}>{NEWS_CATEGORY_LABELS[cat]}</p>
                  <ul className={styles.sources}>
                    {feed.sources.filter((s) => s.category === cat).map((s) => (
                      <li key={s.id}>
                        <span
                          className={`${styles.status} ${s.ok && s.count > 0 ? styles['status--ok'] : s.ok ? styles['status--idle'] : styles['status--down']}`}
                          title={s.ok ? `${s.count} recent items` : 'Feed unavailable right now'}
                        />
                        <a href={s.homepage} target="_blank" rel="noopener noreferrer">{s.name}</a>
                        <span className={styles.source_count}>{s.ok ? s.count : '—'}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
              <p className={styles.note}>
                <Rss size={11} aria-hidden="true" /> Pulled from public RSS/Atom feeds and the Hugging Face API.
                Labs without a public feed can be added in <code>lib/news/sources.ts</code>.
                Machine-readable: <Link href="/api/news">/api/news</Link>
              </p>
            </section>
          </aside>
        </div>
      </div>
    </div>
  );
}
