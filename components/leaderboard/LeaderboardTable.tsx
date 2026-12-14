'use client';

import { Fragment, useState } from 'react';
import Link from 'next/link';
import { ChevronDown, Trophy } from 'lucide-react';
import styles from './LeaderboardTable.module.css';
import type { CapabilityBoard } from '@/lib/api/leaderboard';

interface Props {
  boards: CapabilityBoard[];
}

export function LeaderboardTable({ boards }: Props) {
  const [active, setActive] = useState(boards[0]?.id);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [compareSet, setCompareSet] = useState<string[]>([]);
  const board = boards.find((b) => b.id === active) ?? boards[0];
  if (!board) return null;

  const toggleCompare = (m: string) =>
    setCompareSet((s) => (s.includes(m) ? s.filter((x) => x !== m) : s.length < 6 ? [...s, m] : s));

  return (
    <div>
      <div className={styles.tabs} role="tablist" aria-label="Capability">
        {boards.map((b) => (
          <button
            key={b.id}
            type="button"
            role="tab"
            aria-selected={b.id === board.id}
            className={`${styles.tab} ${b.id === board.id ? styles['tab--active'] : ''}`}
            onClick={() => { setActive(b.id); setExpanded(null); }}
          >
            {b.label}
          </button>
        ))}
      </div>

      <p className={styles.basis}>
        Based on {board.benchmarks.length} benchmark{board.benchmarks.length === 1 ? '' : 's'}:{' '}
        {board.benchmarks.map((b, i) => (
          <Fragment key={b.slug}>
            {i > 0 && ', '}
            <Link href={`/benchmarks/${b.slug}`}>{b.name}</Link>
          </Fragment>
        ))}
      </p>

      <div className={styles.table_wrap}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th className={styles.rank}>#</th>
              <th>Model</th>
              <th className={styles.score_col}>Score</th>
              <th className={styles.num}>Coverage</th>
              <th className={styles.num}>#1 finishes</th>
              <th className={styles.num}>Last eval</th>
              <th aria-label="Compare" />
            </tr>
          </thead>
          <tbody>
            {board.entries.map((e, i) => {
              const open = expanded === e.model;
              return (
                <Fragment key={e.model}>
                  <tr className={open ? styles['row--open'] : undefined}>
                    <td className={styles.rank}>
                      {i < 3 ? <span className={`${styles.medal} ${styles[`medal--${i + 1}`]}`}>{i + 1}</span> : i + 1}
                    </td>
                    <td>
                      <button
                        type="button"
                        className={styles.model}
                        onClick={() => setExpanded(open ? null : e.model)}
                        aria-expanded={open}
                      >
                        <span className={styles.model__name}>{e.model}</span>
                        <span className={styles.model__family}>{e.family}</span>
                        <ChevronDown size={13} aria-hidden="true" className={styles.chev} />
                      </button>
                    </td>
                    <td className={styles.score_col}>
                      <div className={styles.score}>
                        <span className={styles.score__val}>{e.score.toFixed(1)}</span>
                        <span className={styles.bar}><span style={{ width: `${e.score}%` }} /></span>
                      </div>
                    </td>
                    <td className={styles.num}>{e.coverage}/{board.benchmarks.length}</td>
                    <td className={styles.num}>{e.wins > 0 ? <><Trophy size={11} aria-hidden="true" /> {e.wins}</> : '—'}</td>
                    <td className={styles.num}>{e.latest.slice(0, 7)}</td>
                    <td>
                      <label className={styles.check}>
                        <input
                          type="checkbox"
                          checked={compareSet.includes(e.model)}
                          onChange={() => toggleCompare(e.model)}
                          aria-label={`Select ${e.model} to compare`}
                        />
                      </label>
                    </td>
                  </tr>
                  {open && (
                    <tr className={styles.detail}>
                      <td />
                      <td colSpan={6}>
                        <ul className={styles.breakdown}>
                          {e.perBenchmark
                            .slice()
                            .sort((a, b) => b.relative - a.relative)
                            .map((p) => (
                              <li key={p.slug}>
                                <Link href={`/benchmarks/${p.slug}`}>{p.name}</Link>
                                <span className={styles.breakdown__raw}>{p.score.toFixed(1)}</span>
                                <span className={styles.bar}><span style={{ width: `${p.relative}%` }} /></span>
                              </li>
                            ))}
                        </ul>
                      </td>
                    </tr>
                  )}
                </Fragment>
              );
            })}
          </tbody>
        </table>
      </div>

      {compareSet.length > 0 && (
        <div className={styles.compare_bar} role="status">
          <span>{compareSet.length} selected</span>
          <Link
            href={`/compare?models=${compareSet.map(encodeURIComponent).join(',')}`}
            className={styles.compare_btn}
          >
            Compare side by side →
          </Link>
          <button type="button" className={styles.clear} onClick={() => setCompareSet([])}>Clear</button>
        </div>
      )}
    </div>
  );
}
