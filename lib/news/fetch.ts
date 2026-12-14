// ─────────────────────────────────────────────────────────────────────────────
// BenchAtlas — News aggregation (server-only)
// Fetches every source in parallel, normalises RSS/Atom/JSON into NewsItem,
// and caches the *aggregated* result for NEWS_REVALIDATE seconds. Raw feeds are
// not cached individually: several exceed the 2MB data-cache limit.
// ─────────────────────────────────────────────────────────────────────────────

import { unstable_cache } from 'next/cache';
import { NEWS_SOURCES, type NewsCategory, type NewsSource } from './sources';

export const NEWS_REVALIDATE = 1800; // 30 minutes

export interface NewsItem {
  id: string;
  title: string;
  url: string;
  summary: string;
  publishedAt: string; // ISO
  sourceId: string;
  sourceName: string;
  category: NewsCategory;
  authors?: string[];
  upvotes?: number;
}

export interface SourceStatus {
  id: string;
  name: string;
  category: NewsCategory;
  homepage: string;
  ok: boolean;
  count: number;
}

export interface TrendingModel {
  id: string;
  author: string;
  name: string;
  likes: number;
  downloads: number;
  task?: string;
  createdAt?: string;
}

export interface NewsFeed {
  items: NewsItem[];
  sources: SourceStatus[];
  fetchedAt: string;
}

const UA = 'BenchAtlas/1.0 (+https://benchatlas.vercel.app; AI news aggregator)';
const MAX_AGE_DAYS = 30;

// ─── Tiny XML helpers (feeds are simple enough not to need a parser dep) ─────

const ENTITIES: Record<string, string> = {
  amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ',
  hellip: '…', mdash: '—', ndash: '–', rsquo: '’', lsquo: '‘', rdquo: '”', ldquo: '“',
};

function decodeEntities(s: string): string {
  return s.replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (m, code: string) => {
    if (code[0] === '#') {
      const n = code[1] === 'x' || code[1] === 'X' ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10);
      return Number.isFinite(n) ? String.fromCodePoint(n) : m;
    }
    return ENTITIES[code.toLowerCase()] ?? m;
  });
}

function stripCdata(s: string): string {
  return s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1');
}

/** Converts an HTML/escaped fragment into a short plain-text summary. */
function toPlainText(s: string, max = 260): string {
  // Feeds often double-escape HTML, so decode first, then strip tags.
  let text = decodeEntities(stripCdata(s));
  text = text
    .replace(/<(script|style)[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<[^>]+>/g, ' ');
  text = decodeEntities(text)
    .replace(/^arXiv:\S+\s+Announce Type:\s*\S+\s*Abstract:\s*/i, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (text.length > max) text = text.slice(0, max).replace(/\s+\S*$/, '') + '…';
  return text;
}

function tag(block: string, name: string): string | undefined {
  const re = new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)</${name}>`, 'i');
  const m = block.match(re);
  return m ? m[1] : undefined;
}

function atomLink(block: string): string | undefined {
  const links = block.match(/<link\b[^>]*>/gi) ?? [];
  for (const l of links) {
    const rel = l.match(/rel=["']([^"']+)["']/i)?.[1];
    const href = l.match(/href=["']([^"']+)["']/i)?.[1];
    if (href && (!rel || rel === 'alternate')) return href;
  }
  return undefined;
}

function toIso(raw?: string): string | undefined {
  if (!raw) return undefined;
  const d = new Date(stripCdata(raw).trim());
  return Number.isNaN(d.getTime()) ? undefined : d.toISOString();
}

function parseFeed(xml: string, source: NewsSource): NewsItem[] {
  const blocks = xml.match(/<item\b[\s\S]*?<\/item>/gi) ?? xml.match(/<entry\b[\s\S]*?<\/entry>/gi) ?? [];
  const items: NewsItem[] = [];

  for (const b of blocks) {
    const title = toPlainText(tag(b, 'title') ?? '', 220);
    const rawLink = tag(b, 'link');
    const url = decodeEntities(stripCdata(rawLink && !/^\s*$/.test(rawLink) ? rawLink : atomLink(b) ?? tag(b, 'guid') ?? '').trim());
    const publishedAt =
      toIso(tag(b, 'pubDate')) ?? toIso(tag(b, 'published')) ?? toIso(tag(b, 'updated')) ?? toIso(tag(b, 'dc:date'));
    const summary = toPlainText(tag(b, 'description') ?? tag(b, 'summary') ?? tag(b, 'content') ?? '');
    const author = tag(b, 'dc:creator') ?? tag(b, 'name');

    if (!title || !/^https?:\/\//.test(url) || !publishedAt) continue;
    items.push({
      id: `${source.id}:${url}`,
      title,
      url,
      summary,
      publishedAt,
      sourceId: source.id,
      sourceName: source.name,
      category: source.category,
      authors: author ? [toPlainText(author, 80)] : undefined,
    });
  }
  return items;
}

interface HfDailyPaper {
  title?: string;
  publishedAt?: string;
  paper?: {
    id?: string;
    title?: string;
    summary?: string;
    upvotes?: number;
    publishedAt?: string;
    authors?: { name?: string }[];
  };
}

function parseHfDailyPapers(json: unknown, source: NewsSource): NewsItem[] {
  if (!Array.isArray(json)) return [];
  return (json as HfDailyPaper[]).flatMap((d) => {
    const p = d.paper ?? {};
    const id = p.id;
    const title = d.title ?? p.title;
    const publishedAt = toIso(d.publishedAt ?? p.publishedAt);
    if (!id || !title || !publishedAt) return [];
    return [{
      id: `${source.id}:${id}`,
      title: toPlainText(title, 220),
      url: `https://huggingface.co/papers/${id}`,
      summary: toPlainText(p.summary ?? ''),
      publishedAt,
      sourceId: source.id,
      sourceName: source.name,
      category: source.category,
      authors: p.authors?.map((a) => a.name ?? '').filter(Boolean).slice(0, 4),
      upvotes: p.upvotes,
    }];
  });
}

async function fetchSource(source: NewsSource): Promise<NewsItem[]> {
  const res = await fetch(source.url, {
    headers: {
      'User-Agent': UA,
      Accept: source.format === 'rss'
        ? 'application/rss+xml, application/atom+xml, application/xml, text/xml;q=0.9, */*;q=0.8'
        : 'application/json',
    },
    signal: AbortSignal.timeout(8000),
    cache: 'no-store',
  });
  if (!res.ok) throw new Error(`${source.id}: HTTP ${res.status}`);

  const items = source.format === 'hf-daily-papers'
    ? parseHfDailyPapers(await res.json(), source)
    : parseFeed(await res.text(), source);

  const cutoff = Date.now() - MAX_AGE_DAYS * 86_400_000;
  return items
    .filter((i) => new Date(i.publishedAt).getTime() >= cutoff)
    .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt))
    .slice(0, source.limit ?? 20);
}

/** Aggregates every configured source. Never throws: failing sources are reported in `sources`. */
async function buildNewsFeed(): Promise<NewsFeed> {
  const results = await Promise.allSettled(NEWS_SOURCES.map(fetchSource));

  const seen = new Set<string>();
  const items: NewsItem[] = [];
  const sources: SourceStatus[] = NEWS_SOURCES.map((s, i) => {
    const r = results[i];
    const list = r.status === 'fulfilled' ? r.value : [];
    for (const item of list) {
      // De-duplicate across feeds (arXiv cross-lists the same paper in several categories)
      const key = item.title.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 80);
      if (seen.has(key)) continue;
      seen.add(key);
      items.push(item);
    }
    return { id: s.id, name: s.name, category: s.category, homepage: s.homepage, ok: r.status === 'fulfilled', count: list.length };
  });

  // Don't let a far-future timestamp from a misconfigured feed pin itself to the top
  const now = Date.now() + 3_600_000;
  items.forEach((i) => { if (new Date(i.publishedAt).getTime() > now) i.publishedAt = new Date().toISOString(); });
  items.sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));

  return { items, sources, fetchedAt: new Date().toISOString() };
}

export const getNewsFeed = unstable_cache(buildNewsFeed, ['news-feed-v1'], {
  revalidate: NEWS_REVALIDATE,
  tags: ['news'],
});

interface HfModelApi {
  id?: string;
  likes?: number;
  downloads?: number;
  pipeline_tag?: string;
  createdAt?: string;
}

/** Models currently trending on the Hugging Face Hub — a good proxy for "what just dropped". */
export async function getTrendingModels(limit = 10): Promise<TrendingModel[]> {
  try {
    const res = await fetch(
      `https://huggingface.co/api/models?sort=trendingScore&direction=-1&limit=${limit}`,
      { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(8000), next: { revalidate: NEWS_REVALIDATE, tags: ['news'] } }
    );
    if (!res.ok) return [];
    const data = (await res.json()) as HfModelApi[];
    if (!Array.isArray(data)) return [];
    return data.flatMap((m) => {
      if (!m.id) return [];
      const [author, ...rest] = m.id.split('/');
      return [{
        id: m.id,
        author: rest.length ? author : '',
        name: rest.length ? rest.join('/') : author,
        likes: m.likes ?? 0,
        downloads: m.downloads ?? 0,
        task: m.pipeline_tag,
        createdAt: m.createdAt,
      }];
    });
  } catch {
    return [];
  }
}
