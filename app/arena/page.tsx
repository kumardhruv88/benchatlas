import type { Metadata } from 'next';
import Link from 'next/link';
import styles from './page.module.css';
import { Arena } from '@/components/arena/Arena';

export const metadata: Metadata = {
  title: 'Arena — Test models head to head',
  description:
    'Ask two anonymous AI models the same question, vote for the better answer, and build your own Elo leaderboard. Or compare chosen models side by side.',
};

export default function ArenaPage() {
  return (
    <div className={styles.page}>
      <div className="container">
        <header className={styles.header}>
          <p className={styles.eyebrow}>Arena · beta</p>
          <h1 className={styles.title}>Test models yourself</h1>
          <p className={styles.subtitle}>
            Benchmarks measure what researchers chose to test. The Arena measures what <em>you</em> care about:
            two anonymous models answer your prompt, you pick the better one, and the names are revealed after you vote.
            Compare these results with the <Link href="/leaderboards">benchmark leaderboards</Link>.
          </p>
        </header>
        <Arena />
      </div>
    </div>
  );
}
