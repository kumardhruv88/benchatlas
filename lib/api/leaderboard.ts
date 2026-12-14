// ─────────────────────────────────────────────────────────────────────────────
// BenchAtlas — Capability leaderboards
// Aggregates per-benchmark scores into "who is best at what" rankings.
//
// Ranking uses normalizedScore (always higher-is-better, so lower-is-better
// metrics such as toxicity are handled). Raw scores are not comparable across benchmarks (40% on AIME is excellent,
// 40% on HellaSwag is broken), so each score is first expressed relative to the
// best score on that benchmark (best = 100). A model's capability score is the
// mean of its relative scores over the benchmarks in that capability.
// Saturated benchmarks are down-weighted because they barely separate models.
// ─────────────────────────────────────────────────────────────────────────────

import { getBenchmarks } from './benchmarks';
import type { Benchmark, BenchmarkCategory } from '../types/benchmark';

export interface LeaderboardEntry {
  model: string;
  family: string;
  score: number;        // 0-100, relative to the best model per benchmark
  coverage: number;     // benchmarks the model has a score on
  wins: number;         // benchmarks where it holds the top score
  latest: string;       // most recent scoredAt
  perBenchmark: { slug: string; name: string; score: number; relative: number }[];
}

export interface CapabilityBoard {
  id: string;
  label: string;
  benchmarks: { slug: string; name: string }[];
  entries: LeaderboardEntry[];
}

const SATURATED_WEIGHT = 0.35;

function weightOf(b: Benchmark) {
  if (b.saturationStatus === 'saturated' || b.saturationStatus === 'retired') return SATURATED_WEIGHT;
  if (b.saturationStatus === 'approaching-saturation') return 0.7;
  return 1;
}

function buildBoard(id: string, label: string, benches: Benchmark[], minCoverage: number): CapabilityBoard {
  const acc = new Map<string, {
    family: string; wSum: number; wTotal: number; wins: number; latest: string;
    perBenchmark: LeaderboardEntry['perBenchmark'];
  }>();

  for (const b of benches) {
    if (b.scores.length === 0) continue;
    // Keep the best entry per model on this benchmark (some models have several runs)
    const best = new Map<string, (typeof b.scores)[number]>();
    for (const s of b.scores) {
      const prev = best.get(s.modelName);
      if (!prev || s.normalizedScore > prev.normalizedScore) best.set(s.modelName, s);
    }
    const top = Math.max(...Array.from(best.values()).map((s) => s.normalizedScore));
    if (top <= 0) continue;
    const w = weightOf(b);

    for (const s of best.values()) {
      const rel = (s.normalizedScore / top) * 100;
      const cur = acc.get(s.modelName) ?? { family: s.modelFamily, wSum: 0, wTotal: 0, wins: 0, latest: '', perBenchmark: [] };
      cur.wSum += rel * w;
      cur.wTotal += w;
      if (s.normalizedScore === top) cur.wins += 1;
      if (s.scoredAt > cur.latest) cur.latest = s.scoredAt;
      cur.perBenchmark.push({ slug: b.slug, name: b.abbreviation ?? b.name, score: s.score, relative: rel });
      acc.set(s.modelName, cur);
    }
  }

  const entries: LeaderboardEntry[] = Array.from(acc.entries())
    .filter(([, v]) => v.perBenchmark.length >= minCoverage)
    .map(([model, v]) => ({
      model,
      family: v.family,
      score: v.wSum / v.wTotal,
      coverage: v.perBenchmark.length,
      wins: v.wins,
      latest: v.latest,
      perBenchmark: v.perBenchmark,
    }))
    .sort((a, b) => b.score - a.score || b.coverage - a.coverage);

  return {
    id,
    label,
    benchmarks: benches.filter((b) => b.scores.length > 0).map((b) => ({ slug: b.slug, name: b.abbreviation ?? b.name })),
    entries,
  };
}

/** Capability groups shown on /leaderboards. Categories with sparse data are merged. */
const GROUPS: { id: string; label: string; categories: BenchmarkCategory[] }[] = [
  { id: 'reasoning',  label: 'Reasoning & knowledge', categories: ['reasoning', 'knowledge', 'factuality', 'multilingual'] },
  { id: 'math',       label: 'Mathematics',           categories: ['mathematics'] },
  { id: 'coding',     label: 'Coding',                categories: ['coding'] },
  { id: 'agentic',    label: 'Agents & tool use',     categories: ['agents', 'agentic-tool-use'] },
  { id: 'safety',     label: 'Safety & alignment',    categories: ['safety', 'safety-alignment', 'hallucination'] },
];

export function getCapabilityBoards(): { overall: CapabilityBoard; boards: CapabilityBoard[] } {
  const all = getBenchmarks();
  const boards = GROUPS.map((g) => {
    const benches = all.filter((b) => g.categories.includes(b.category));
    return buildBoard(g.id, g.label, benches, 1);
  }).filter((b) => b.entries.length > 0);

  // Overall uses every benchmark, including categories not covered by a group
  const overall = buildBoard('overall', 'Overall', all, 3);
  return { overall, boards };
}
