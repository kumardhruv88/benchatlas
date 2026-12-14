'use client';

import { useEffect, useMemo, useState } from 'react';
import { Search, ExternalLink, ArrowUp } from 'lucide-react';
import styles from './NewsFeed.module.css';
import type { NewsItem, SourceStatus } from '@/lib/news/fetch';
import { NEWS_CATEGORY_LABELS, type NewsCategory } from '@/lib/news/sources';

type Filter = 'all' | NewsCategory;

const FILTERS: Filter[] = ['all', 'lab', 'research', 'media', 'community'];

const TOPICS: { label: string; pattern: RegExp }[] = [
  { label: 'Model releases', pattern: /\b(launch|release[sd]?|introduc|announc|open[- ]?weights?|new model|GPT-?\d|Claude|Gemini|Llama|Mistral|Qwen|DeepSeek|Grok)\b/i },
  { label: 'Agents', pattern: /\bagent(s|ic)?\b/i },
  { label: 'Benchmarks & evals', pattern: /\b(benchmark|eval(uation)?s?|leaderboard|SWE-bench|GPQA|MMLU|ARC-AGI|arena)\b/i },
  { label: 'Reasoning', pattern: /\breason(ing)?\b|chain[- ]of[- ]thought/i },
  { label: 'Safety & policy', pattern: /\b(safety|alignment|policy|regulat|law|act\b|risk|security)/i },
  { label: 'Multimodal', pattern: /\b(vision|image|video|audio|speech|multimodal|robot)/i },
];

// Before mount we group by UTC day (matches the server render); after mount
// we regroup by the viewer's local day.
function dayKey(iso: string, local: boolean) {
  if (!local) return iso.slice(0, 10);
  const d = new Date(iso);
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
}

function dayLabel(iso: string, now: Date) {
  const d = new Date(iso);
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const that = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const diff = Math.round((today - that) / 86_400_000);
  if (diff === 0) return 'Today';
  if (diff === 1) return 'Yesterday';
  return d.toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' });
}

function relTime(iso: string, now: Date) {
  const mins = Math.max(0, Math.round((now.getTime() - new Date(iso).getTime()) / 60_000));
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.round(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.round(hrs / 24)}d ago`;
}

interface Props {
  items: NewsItem[];
  sources: SourceStatus[];
  initialFilter?: Filter;
}

export function NewsFeed({ items, sources, initialFilter = 'all' }: Props) {
  const [filter, setFilter] = useState<Filter>(initialFilter);
  const [source, setSource] = useState('all');
  const [topic, setTopic] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [visible, setVisible] = useState(60);
  // Rendered relative times depend on the viewer's clock — compute after mount
  // so server and client markup agree.
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    // Deep-link support: /news?tab=research (read client-side to keep the page ISR-cacheable)
    const tab = new URLSearchParams(window.location.search).get('tab');
    if (tab && (FILTERS as string[]).includes(tab)) setFilter(tab as Filter);
    setNow(new Date());
    const t = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(t);
  }, []);

  const counts = useMemo(() => {
    const c: Record<Filter, number> = { all: items.length, lab: 0, research: 0, media: 0, community: 0 };
    items.forEach((i) => { c[i.category] += 1; });
    return c;
  }, [items]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const topicRe = TOPICS.find((t) => t.label === topic)?.pattern;
    return items.filter((i) =>
      (filter === 'all' || i.category === filter) &&
      (source === 'all' || i.sourceId === source) &&
      (!topicRe || topicRe.test(`${i.title} ${i.summary}`)) &&
      (!q || `${i.title} ${i.summary} ${i.sourceName} ${i.authors?.join(' ') ?? ''}`.toLowerCase().includes(q))
    );
  }, [items, filter, source, topic, query]);

  const groups = useMemo(() => {
    const out: { key: string; iso: string; items: NewsItem[] }[] = [];
    filtered.slice(0, visible).forEach((item) => {
      const key = dayKey(item.publishedAt, now !== null);
      const last = out[out.length - 1];
      if (last && last.key === key) last.items.push(item);
      else out.push({ key, iso: item.publishedAt, items: [item] });
    });
    return out;
  }, [filtered, visible, now]);

  const sourceOptions = sources.filter((s) => s.ok && s.count > 0 && (filter === 'all' || s.category === filter));

  return (
    <div className={styles.feed}>
      <div className={styles.toolbar}>
        <div className={styles.tabs} role="tablist" aria-label="News category">
          {FILTERS.map((f) => (
            <button
              key={f}
              type="button"
              role="tab"
              aria-selected={filter === f}
              className={`${styles.tab} ${filter === f ? styles['tab--active'] : ''}`}
              onClick={() => { setFilter(f); setSource('all'); setVisible(60); }}
            >
              {f === 'all' ? 'All' : NEWS_CATEGORY_LABELS[f]}
              <span className={styles.tab__count}>{counts[f]}</span>
            </button>
          ))}
        </div>

        <div className={styles.controls}>
          <label className={styles.search}>
            <Search size={14} aria-hidden="true" />
            <input
              type="search"
              placeholder="Search headlines, papers, authors…"
              value={query}
              onChange={(e) => { setQuery(e.target.value); setVisible(60); }}
              aria-label="Search news"
            />
          </label>
          <select
            className={styles.select}
            value={source}
            onChange={(e) => { setSource(e.target.value); setVisible(60); }}
            aria-label="Filter by source"
          >
            <option value="all">All sources</option>
            {sourceOptions.map((s) => (
              <option key={s.id} value={s.id}>{s.name} ({s.count})</option>
            ))}
          </select>
        </div>

        <div className={styles.topics} aria-label="Topics">
          {TOPICS.map((t) => (
            <button
              key={t.label}
              type="button"
              aria-pressed={topic === t.label}
              className={`${styles.topic} ${topic === t.label ? styles['topic--active'] : ''}`}
              onClick={() => { setTopic(topic === t.label ? null : t.label); setVisible(60); }}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className={styles.empty} role="status">
          No stories match these filters right now. Try clearing the search or picking another source.
        </div>
      ) : (
        groups.map((g) => (
          <section key={g.key} className={styles.day}>
            <h2 className={styles.day__label}>
              {now ? dayLabel(g.iso, now) : new Date(g.iso).toISOString().slice(0, 10)}
              <span>{g.items.length}</span>
            </h2>
            <ul className={styles.list}>
              {g.items.map((item) => (
                <li key={item.id} className={styles.item}>
                  <div className={styles.item__meta}>
                    <span className={`${styles.badge} ${styles[`badge--${item.category}`]}`}>
                      {item.sourceName}
                    </span>
                    {now && <time dateTime={item.publishedAt}>{relTime(item.publishedAt, now)}</time>}
                    {item.upvotes != null && item.upvotes > 0 && (
                      <span className={styles.upvotes} title="Hugging Face upvotes">
                        <ArrowUp size={11} aria-hidden="true" /> {item.upvotes}
                      </span>
                    )}
                  </div>
                  <a href={item.url} target="_blank" rel="noopener noreferrer" className={styles.item__title}>
                    {item.title}
                    <ExternalLink size={12} aria-hidden="true" className={styles.item__ext} />
                  </a>
                  {item.summary && <p className={styles.item__summary}>{item.summary}</p>}
                  {item.authors && item.authors.length > 0 && (
                    <p className={styles.item__authors}>{item.authors.join(', ')}</p>
                  )}
                </li>
              ))}
            </ul>
          </section>
        ))
      )}

      {filtered.length > visible && (
        <button type="button" className={styles.more} onClick={() => setVisible((v) => v + 60)}>
          Show more ({filtered.length - visible} remaining)
        </button>
      )}
    </div>
  );
}
