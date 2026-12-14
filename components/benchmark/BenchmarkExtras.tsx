import Link from 'next/link';
import { GitCompare, Swords, Terminal } from 'lucide-react';
import styles from './BenchmarkExtras.module.css';
import type { Benchmark } from '@/lib/types';
import { formatScore } from '@/lib/utils/format';

// ─── Headroom gauge ───────────────────────────────────────────────────────────
// One horizontal 0-100 scale with chance, median model, best model, human
// baseline and the saturation threshold, so "how much room is left" is visible
// at a glance.

export function HeadroomGauge({ benchmark }: { benchmark: Benchmark }) {
  const scores = benchmark.scores.map((s) => s.normalizedScore).sort((a, b) => a - b);
  if (scores.length === 0) return null;

  const top = scores[scores.length - 1];
  const median = scores[Math.floor(scores.length / 2)];
  const human = benchmark.humanBaseline;
  const chance = benchmark.randomBaseline ?? benchmark.chanceLevel;
  const threshold = benchmark.saturationThreshold;
  const clamp = (v: number) => Math.max(0, Math.min(100, v));

  const gapToHuman = human != null ? top - human : undefined;

  const markers = [
    chance != null && { key: 'chance', label: 'Chance', value: chance, cls: styles['m--chance'] },
    { key: 'median', label: 'Median model', value: median, cls: styles['m--median'] },
    human != null && { key: 'human', label: 'Human', value: human, cls: styles['m--human'] },
  ].filter(Boolean) as { key: string; label: string; value: number; cls: string }[];

  return (
    <div className={styles.gauge}>
      <div className={styles.gauge__track} role="img" aria-label={`Best model ${top.toFixed(1)} of 100${human != null ? `, human baseline ${human}` : ''}`}>
        {threshold != null && (
          <span className={styles.gauge__sat} style={{ left: `${clamp(threshold)}%` }} title={`Saturation threshold: ${threshold}%`} />
        )}
        <span className={styles.gauge__fill} style={{ width: `${clamp(top)}%` }} />
        {markers.map((m) => (
          <span key={m.key} className={`${styles.marker} ${m.cls}`} style={{ left: `${clamp(m.value)}%` }}>
            <span className={styles.marker__label}>{m.label} {m.value.toFixed(0)}</span>
          </span>
        ))}
      </div>
      <div className={styles.gauge__scale} aria-hidden="true"><span>0</span><span>50</span><span>100</span></div>
      <dl className={styles.gauge__stats}>
        <div><dt>Best (normalized)</dt><dd>{top.toFixed(1)}</dd></div>
        <div><dt>Median model</dt><dd>{median.toFixed(1)}</dd></div>
        {gapToHuman != null && (
          <div>
            <dt>Best vs. human</dt>
            <dd className={gapToHuman >= 0 ? styles.pos : styles.neg}>{gapToHuman >= 0 ? '+' : ''}{gapToHuman.toFixed(1)}</dd>
          </div>
        )}
        <div><dt>Headroom to 100</dt><dd>{(100 - top).toFixed(1)}</dd></div>
      </dl>
    </div>
  );
}

// ─── Run it yourself ─────────────────────────────────────────────────────────
// Task names for EleutherAI's lm-evaluation-harness. Only benchmarks with a
// known task id get a ready-to-run command.

const LM_EVAL_TASKS: Record<string, { task: string; extra?: string }> = {
  mmlu: { task: 'mmlu', extra: '--num_fewshot 5' },
  'arc-challenge': { task: 'arc_challenge' },
  hellaswag: { task: 'hellaswag' },
  gsm8k: { task: 'gsm8k', extra: '--num_fewshot 5' },
  truthfulqa: { task: 'truthfulqa_mc2' },
  winogrande: { task: 'winogrande', extra: '--num_fewshot 5' },
  piqa: { task: 'piqa' },
  drop: { task: 'drop' },
  triviaqa: { task: 'triviaqa' },
  nq: { task: 'nq_open' },
  gpqa: { task: 'gpqa_diamond_zeroshot' },
  'minerva-math': { task: 'minerva_math', extra: '--num_fewshot 4' },
  humaneval: { task: 'humaneval', extra: '--confirm_run_unsafe_code' },
  mbpp: { task: 'mbpp', extra: '--confirm_run_unsafe_code' },
};

export function RunItYourself({ benchmark }: { benchmark: Benchmark }) {
  const spec = LM_EVAL_TASKS[benchmark.slug];
  const harnesses = benchmark.evaluationHarnesses ?? [];
  if (!spec && harnesses.length === 0 && !benchmark.repositoryUrl) return null;

  const command = spec
    ? [
        'pip install lm-eval',
        `lm_eval --model hf \\`,
        `  --model_args pretrained=meta-llama/Llama-3.1-8B-Instruct \\`,
        `  --tasks ${spec.task}${spec.extra ? ` ${spec.extra}` : ''} \\`,
        `  --batch_size auto`,
      ].join('\n')
    : undefined;

  return (
    <div className={styles.run}>
      {command ? (
        <>
          <p className={styles.run__intro}>
            <Terminal size={13} aria-hidden="true" /> Reproduce scores locally with{' '}
            <a href="https://github.com/EleutherAI/lm-evaluation-harness" target="_blank" rel="noopener noreferrer">lm-evaluation-harness</a>.
            Swap <code>pretrained=</code> for any Hugging Face model.
          </p>
          <pre className={styles.code}><code>{command}</code></pre>
          <p className={styles.run__note}>
            Numbers can differ from published results: prompt templates, few-shot examples and normalization all move scores by several points.
          </p>
        </>
      ) : (
        <p className={styles.run__intro}>
          <Terminal size={13} aria-hidden="true" /> This benchmark runs in its own harness
          {harnesses.length > 0 && <> ({harnesses.join(', ')})</>}
          {benchmark.repositoryUrl && (
            <>. Setup instructions are in the{' '}
              <a href={benchmark.repositoryUrl} target="_blank" rel="noopener noreferrer">official repository</a>
            </>
          )}.
        </p>
      )}
    </div>
  );
}

// ─── Citation ────────────────────────────────────────────────────────────────

export function Citation({ benchmark }: { benchmark: Benchmark }) {
  const p = benchmark.paper;
  if (!p) return null;
  const firstAuthor = p.authors?.[0]?.split(' ').pop()?.toLowerCase().replace(/[^a-z]/g, '') || benchmark.slug.replace(/[^a-z0-9]/g, '');
  const key = `${firstAuthor}${p.year}${benchmark.slug.replace(/[^a-z0-9]/g, '')}`;
  const lines = [
    `@article{${key},`,
    `  title   = {${p.title}},`,
    p.authors?.length ? `  author  = {${p.authors.join(' and ')}},` : undefined,
    p.venue ? `  journal = {${p.venue}},` : undefined,
    `  year    = {${p.year}},`,
    p.arxivId ? `  eprint  = {${p.arxivId}},` : undefined,
    `  url     = {${p.url}}`,
    '}',
  ].filter(Boolean);
  return <pre className={styles.code}><code>{lines.join('\n')}</code></pre>;
}

// ─── Compare / Arena CTA ─────────────────────────────────────────────────────

export function CompareCta({ benchmark }: { benchmark: Benchmark }) {
  const top = Array.from(
    new Set([...benchmark.scores].sort((a, b) => b.normalizedScore - a.normalizedScore).map((s) => s.modelName))
  ).slice(0, 3);
  if (top.length < 2) return null;
  return (
    <div className={styles.cta}>
      <Link href={`/compare?models=${top.map(encodeURIComponent).join(',')}`} className={styles.cta__card}>
        <GitCompare size={16} aria-hidden="true" />
        <span>
          <strong>Compare the top {top.length} across every benchmark</strong>
          <em>{top.join(' · ')}</em>
        </span>
      </Link>
      <Link href="/arena" className={styles.cta__card}>
        <Swords size={16} aria-hidden="true" />
        <span>
          <strong>Test models on your own prompts</strong>
          <em>Blind head-to-head battles in the Arena</em>
        </span>
      </Link>
    </div>
  );
}

// ─── On this page ────────────────────────────────────────────────────────────

export function OnThisPage({ items }: { items: { id: string; label: string }[] }) {
  return (
    <nav className={styles.toc} aria-label="On this page">
      <p className={styles.toc__title}>On this page</p>
      <ul>
        {items.map((i) => (
          <li key={i.id}><a href={`#${i.id}`}>{i.label}</a></li>
        ))}
      </ul>
    </nav>
  );
}
