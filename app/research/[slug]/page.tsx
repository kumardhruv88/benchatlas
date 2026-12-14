import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, ArrowRight, BookOpen, Clock, ExternalLink, Info } from 'lucide-react';
import styles from './page.module.css';
import { RESEARCH_ARTICLES, RESEARCH_MAP, type ArticleBlock } from '@/lib/data/research';
import { getBenchmarks, getBenchmarkBySlug } from '@/lib/api/benchmarks';
import { CategoryBadge, SaturationBadge } from '@/components/ui/Badge';
import { formatScore } from '@/lib/utils/format';

export function generateStaticParams() {
  return RESEARCH_ARTICLES.map((a) => ({ slug: a.slug }));
}

export const dynamicParams = false;

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const article = RESEARCH_MAP.get(slug);
  if (!article) return { title: 'Report not found' };
  return {
    title: `${article.title} — Research`,
    description: article.excerpt,
    openGraph: { type: 'article', title: article.title, description: article.excerpt, publishedTime: article.date },
  };
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
}

function BenchmarkTable({ block }: { block: Extract<ArticleBlock, { type: 'benchmarks' }> }) {
  const rows = getBenchmarks().filter(block.select);
  if (rows.length === 0) return null;
  return (
    <figure className={styles.figure}>
      <div className={styles.table_wrap}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th>Benchmark</th>
              <th>Category</th>
              <th className={styles.num}>Top score</th>
              <th className={styles.num}>Human</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((b) => {
              const top = b.topScore ?? (b.scores.length ? Math.max(...b.scores.map((s) => s.score)) : undefined);
              return (
                <tr key={b.id}>
                  <td><Link href={`/benchmarks/${b.slug}`}>{b.abbreviation ?? b.name}</Link></td>
                  <td><CategoryBadge category={b.category} size="sm" /></td>
                  <td className={styles.num}>{top != null ? formatScore(top) : '—'}</td>
                  <td className={styles.num}>{b.humanBaseline != null ? formatScore(b.humanBaseline) : '—'}</td>
                  <td><SaturationBadge status={b.saturationStatus} /></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <figcaption>{block.caption}. Live from the BenchAtlas index.</figcaption>
    </figure>
  );
}

function Block({ block }: { block: ArticleBlock }) {
  switch (block.type) {
    case 'h2':
      return <h2 className={styles.h2}>{block.text}</h2>;
    case 'p':
      return <p className={styles.p}>{block.text}</p>;
    case 'quote':
      return (
        <blockquote className={styles.quote}>
          <p>{block.text}</p>
          {block.cite && <cite>{block.cite}</cite>}
        </blockquote>
      );
    case 'list':
      return <ul className={styles.list}>{block.items.map((i) => <li key={i}>{i}</li>)}</ul>;
    case 'callout':
      return (
        <aside className={styles.callout}>
          <Info size={16} aria-hidden="true" />
          <div>
            <p className={styles.callout__title}>{block.title}</p>
            <p>{block.text}</p>
          </div>
        </aside>
      );
    case 'benchmarks':
      return <BenchmarkTable block={block} />;
  }
}

export default async function ResearchArticlePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const article = RESEARCH_MAP.get(slug);
  if (!article) notFound();

  const idx = RESEARCH_ARTICLES.findIndex((a) => a.slug === slug);
  const next = RESEARCH_ARTICLES[(idx + 1) % RESEARCH_ARTICLES.length];
  const related = article.relatedBenchmarks
    .map((s) => getBenchmarkBySlug(s))
    .filter((b): b is NonNullable<typeof b> => Boolean(b));

  return (
    <article className={styles.page}>
      <div className="container">
        <Link href="/research" className={styles.back}>
          <ArrowLeft size={14} aria-hidden="true" /> All research
        </Link>

        <header className={styles.header}>
          <p className={styles.meta}>
            <span className={styles.kicker}>{article.kicker}</span>
            <span aria-hidden="true">•</span>
            <time dateTime={article.date}>{formatDate(article.date)}</time>
            <span aria-hidden="true">•</span>
            <span className={styles.reading}><Clock size={12} aria-hidden="true" /> {article.readingMinutes} min read</span>
          </p>
          <h1 className={styles.title}>{article.title}</h1>
          <p className={styles.lede}>{article.excerpt}</p>
        </header>

        <div className={styles.layout}>
          <div className={styles.body}>
            <section className={styles.takeaways} aria-labelledby="takeaways">
              <h2 id="takeaways">Key takeaways</h2>
              <ol>{article.keyTakeaways.map((t) => <li key={t}>{t}</li>)}</ol>
            </section>

            {article.body.map((block, i) => <Block key={i} block={block} />)}

            {slug === 'memorization-vs-reasoning' && (
              <p className={styles.p}>
                <Link href="/research/contamination" className={styles.inline_link}>
                  Open the Contamination Matrix <ArrowRight size={13} aria-hidden="true" />
                </Link>
              </p>
            )}

            <section className={styles.references} aria-labelledby="refs">
              <h2 id="refs" className={styles.h2}>References</h2>
              <ol>
                {article.references.map((r) => (
                  <li key={r.url}>
                    <a href={r.url} target="_blank" rel="noopener noreferrer">
                      {r.title} <ExternalLink size={11} aria-hidden="true" />
                    </a>
                  </li>
                ))}
              </ol>
            </section>
          </div>

          <aside className={styles.sidebar}>
            {related.length > 0 && (
              <div className={styles.panel}>
                <p className={styles.panel__title}><BookOpen size={12} aria-hidden="true" /> Benchmarks discussed</p>
                <ul className={styles.related}>
                  {related.map((b) => (
                    <li key={b.slug}>
                      <Link href={`/benchmarks/${b.slug}`}>{b.name}</Link>
                      <SaturationBadge status={b.saturationStatus} />
                    </li>
                  ))}
                </ul>
              </div>
            )}
            <div className={styles.panel}>
              <p className={styles.panel__title}>Up next</p>
              <Link href={`/research/${next.slug}`} className={styles.next}>
                <span className={styles.kicker}>{next.kicker}</span>
                <span className={styles.next__title}>{next.title}</span>
              </Link>
            </div>
          </aside>
        </div>
      </div>
    </article>
  );
}
