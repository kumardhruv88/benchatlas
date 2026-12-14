import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, Swords } from 'lucide-react';
import styles from './page.module.css';
import { getCapabilityBoards } from '@/lib/api/leaderboard';
import { LeaderboardTable } from '@/components/leaderboard/LeaderboardTable';

export const metadata: Metadata = {
  title: 'Leaderboards — Which model is best at what?',
  description:
    'Capability leaderboards for LLMs: reasoning, mathematics, coding, agents and safety, aggregated from every benchmark in the BenchAtlas index.',
};

export default function LeaderboardsPage() {
  const { overall, boards } = getCapabilityBoards();
  const allBoards = [overall, ...boards];

  return (
    <div className={styles.page}>
      <div className="container">
        <header className={styles.header}>
          <p className={styles.eyebrow}>Capability leaderboards</p>
          <h1 className={styles.title}>Which model is best at what?</h1>
          <p className={styles.subtitle}>
            Benchmark scores rolled up by capability. Each score is relative to the best model on that benchmark (best = 100),
            then averaged. Saturated benchmarks count for less because they barely separate frontier models.
          </p>
        </header>

        <section className={styles.champions} aria-label="Category leaders">
          {boards.map((b) => {
            const [first, second, third] = b.entries;
            return (
              <div key={b.id} className={styles.champion}>
                <p className={styles.champion__cat}>{b.label}</p>
                {first && (
                  <>
                    <p className={styles.champion__model}>{first.model}</p>
                    <p className={styles.champion__score}>{first.score.toFixed(1)} <span>/ 100</span></p>
                  </>
                )}
                <ol className={styles.champion__rest} start={2}>
                  {[second, third].filter(Boolean).map((e) => (
                    <li key={e!.model}>{e!.model} <span>{e!.score.toFixed(1)}</span></li>
                  ))}
                </ol>
              </div>
            );
          })}
        </section>

        <LeaderboardTable boards={allBoards} />

        <section className={styles.method}>
          <div>
            <h2 className={styles.method__title}>How to read this</h2>
            <ul>
              <li><strong>Score</strong>: weighted mean of relative scores across the capability&apos;s benchmarks (not-saturated ×1, approaching ×0.7, saturated ×0.35).</li>
              <li><strong>Coverage</strong>: how many of those benchmarks the model has a reported score on. Low coverage means a less reliable rank.</li>
              <li><strong>Overall</strong> only includes models with at least three benchmark results.</li>
              <li>Scores come from official reports and papers linked on each benchmark page. Select rows to open them in Compare.</li>
            </ul>
          </div>
          <Link href="/arena" className={styles.arena_cta}>
            <Swords size={20} aria-hidden="true" />
            <span>
              <strong>Benchmarks only tell half the story.</strong>
              Put models head-to-head on your own prompts in the Arena.
            </span>
            <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </section>
      </div>
    </div>
  );
}
