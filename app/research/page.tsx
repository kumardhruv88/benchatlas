import { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, Grid3x3, Newspaper } from 'lucide-react';
import styles from './page.module.css';
import { RESEARCH_ARTICLES } from '@/lib/data/research';
import { getBenchmarks } from '@/lib/api/benchmarks';

export const metadata: Metadata = {
  title: 'Research — BenchAtlas',
  description: 'Deep dives and analysis on AI evaluation, benchmark saturation, and data contamination.',
};

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric', timeZone: 'UTC' });
}

/** Headroom chart for the featured report: best model vs. human baseline, from live index data. */
function HeadroomChart() {
  const rows = getBenchmarks()
    .filter((b) => b.humanBaseline != null && b.scores.length > 0)
    .map((b) => ({
      slug: b.slug,
      name: b.abbreviation ?? b.name,
      top: b.topScore ?? Math.max(...b.scores.map((s) => s.score)),
      human: b.humanBaseline as number,
      status: b.saturationStatus,
    }))
    .sort((a, b) => b.top - a.top)
    .slice(0, 9);

  return (
    <div className={styles.chart} aria-label="Top model score versus human baseline per benchmark">
      <p className={styles.chart__title}>Best model vs. human baseline</p>
      <ul className={styles.chart__rows}>
        {rows.map((r) => (
          <li key={r.slug} className={styles.chart__row}>
            <span className={styles.chart__label}>{r.name}</span>
            <span className={styles.chart__track}>
              <span
                className={`${styles.chart__bar} ${r.status === 'saturated' ? styles['chart__bar--sat'] : ''}`}
                style={{ width: `${Math.min(100, r.top)}%` }}
              />
              <span className={styles.chart__human} style={{ left: `${Math.min(100, r.human)}%` }} title={`Human: ${r.human}%`} />
            </span>
            <span className={styles.chart__value}>{r.top.toFixed(1)}</span>
          </li>
        ))}
      </ul>
      <p className={styles.chart__legend}>
        <span><i className={styles['legend--sat']} /> saturated</span>
        <span><i className={styles['legend--open']} /> headroom left</span>
        <span><i className={styles['legend--human']} /> human baseline</span>
      </p>
    </div>
  );
}

export default function ResearchPage() {
  const [featured, ...rest] = RESEARCH_ARTICLES;

  return (
    <div className={styles.page}>
      <div className="container">
        <header className={styles.header}>
          <h1 className={styles.title}>Research & Analysis</h1>
          <p className={styles.subtitle}>
            In-depth analysis of benchmark saturation, data contamination, and the shifting paradigms of AI evaluation methodology.
          </p>
        </header>

        <section className={styles.featured_article}>
          <Link href={`/research/${featured.slug}`} className={styles.featured_image_wrapper} aria-label={`Read ${featured.title}`}>
            <HeadroomChart />
          </Link>
          <div className={styles.featured_content}>
            <div className={styles.article_meta}>
              <span>{featured.kicker}</span>
              <span>•</span>
              <span>{formatDate(featured.date)}</span>
              <span>•</span>
              <span>{featured.readingMinutes} min read</span>
            </div>
            <Link href={`/research/${featured.slug}`} className={styles.featured_title}>
              {featured.title}
            </Link>
            <p className={styles.featured_excerpt}>{featured.excerpt}</p>
            <Link href={`/research/${featured.slug}`} className={styles.read_more}>
              Read full report <span>&rarr;</span>
            </Link>
          </div>
        </section>

        <section className={styles.articles_grid}>
          {rest.map((a) => (
            <article key={a.slug} className={styles.article_card}>
              <div className={styles.article_meta}>
                <span>{a.kicker}</span>
                <span>•</span>
                <span>{formatDate(a.date)}</span>
              </div>
              <Link href={`/research/${a.slug}`} className={styles.article_card_title}>
                {a.title}
              </Link>
              <p className={styles.article_card_excerpt}>{a.excerpt}</p>
              <Link href={`/research/${a.slug}`} className={styles.read_more}>
                Read report <span>&rarr;</span>
              </Link>
            </article>
          ))}
        </section>

        <section className={styles.tools}>
          <Link href="/research/contamination" className={styles.tool_card}>
            <Grid3x3 size={18} aria-hidden="true" />
            <span className={styles.tool_card__title}>Contamination Matrix</span>
            <span className={styles.tool_card__desc}>Heat-map of training-data contamination risk across every model and benchmark in the index.</span>
            <span className={styles.read_more}>Open matrix <ArrowRight size={13} aria-hidden="true" /></span>
          </Link>
          <Link href="/news?tab=research" className={styles.tool_card}>
            <Newspaper size={18} aria-hidden="true" />
            <span className={styles.tool_card__title}>Today&apos;s papers</span>
            <span className={styles.tool_card__desc}>New papers from arXiv (cs.CL, cs.AI, cs.LG) and Hugging Face Daily Papers, updated every 30 minutes.</span>
            <span className={styles.read_more}>Browse papers <ArrowRight size={13} aria-hidden="true" /></span>
          </Link>
        </section>
      </div>
    </div>
  );
}
