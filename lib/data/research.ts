// ─────────────────────────────────────────────────────────────────────────────
// BenchAtlas — Research reports
// Long-form analysis rendered at /research/[slug]. Blocks of type `benchmarks`
// render a live table from the benchmark index, so numbers never drift from
// the data the rest of the site uses.
// ─────────────────────────────────────────────────────────────────────────────

import type { Benchmark } from '../types/benchmark';

export type ArticleBlock =
  | { type: 'p'; text: string }
  | { type: 'h2'; text: string }
  | { type: 'quote'; text: string; cite?: string }
  | { type: 'list'; items: string[] }
  | { type: 'callout'; title: string; text: string }
  | { type: 'benchmarks'; caption: string; select: (b: Benchmark) => boolean };

export interface ResearchArticle {
  slug: string;
  title: string;
  kicker: string;
  date: string; // ISO
  readingMinutes: number;
  excerpt: string;
  keyTakeaways: string[];
  body: ArticleBlock[];
  relatedBenchmarks: string[];
  references: { title: string; url: string }[];
}

export const RESEARCH_ARTICLES: ResearchArticle[] = [
  {
    slug: 'saturation-crisis',
    title: 'The Benchmark Saturation Crisis',
    kicker: 'Analysis',
    date: '2026-08-24',
    readingMinutes: 9,
    excerpt:
      'With o3 and Claude 3.5 Sonnet effectively maximizing scores on traditional benchmarks like MMLU, HumanEval, and GSM8K, the industry faces an evaluation crisis. We examine the shift towards contamination-free continuous evaluation and expert-level olympic reasoning.',
    keyTakeaways: [
      'A benchmark is "saturated" once frontier models cluster near its ceiling; at that point it no longer separates good models from great ones.',
      'Most first-generation LLM benchmarks (MMLU, HellaSwag, GSM8K, HumanEval, ARC) are now saturated, and most of them also carry high contamination risk.',
      'The field is moving to three kinds of replacement: harder expert-written sets, continuously refreshed sets, and agentic task suites.',
      'Treat a saturated benchmark as a floor check (is the model broken?) rather than a ranking signal.',
    ],
    body: [
      { type: 'h2', text: 'What saturation actually means' },
      { type: 'p', text: 'A benchmark is useful for ranking models only while there is headroom: room between the best model and the ceiling for differences in capability to show up as differences in score. Once the frontier clusters within a few points of the maximum, or of the human expert baseline, the remaining gap is dominated by label noise, prompt formatting and sampling variance rather than capability.' },
      { type: 'p', text: 'Saturation is not the same as "solved". Many saturated benchmarks still contain questions models get wrong, but a meaningful share of those residual errors are mislabelled or ambiguous items. Once the ceiling of a benchmark is its own annotation quality, pushing the score higher stops meaning anything.' },
      { type: 'benchmarks', caption: 'Benchmarks in the BenchAtlas index currently marked as saturated', select: (b) => b.saturationStatus === 'saturated' },
      { type: 'h2', text: 'Why it happened so fast' },
      { type: 'p', text: 'Three forces compound. First, scale: each model generation brought large across-the-board gains, and static test sets cannot move. Second, optimisation pressure: once a benchmark becomes the headline number in launch posts, training mixtures, prompting strategies and decoding settings are tuned toward it. Third, contamination: benchmarks published on the open web before a model\'s training cutoff can leak into pre-training data, verbatim or paraphrased.' },
      { type: 'quote', text: 'When a measure becomes a target, it ceases to be a good measure.', cite: 'Goodhart\'s law, as paraphrased by Marilyn Strathern' },
      { type: 'h2', text: 'What replaces them' },
      { type: 'list', items: [
        'Expert-written, Google-proof sets such as GPQA, Humanity\'s Last Exam and FrontierMath, where questions are written by domain specialists and checked so that non-experts with web access still fail them.',
        'Continuously refreshed sets such as LiveCodeBench and LiveBench, which add new problems after model cutoffs so every score can be computed on a contamination-free window.',
        'Agentic suites such as SWE-bench (Verified) and WebArena, which score multi-step task completion in real environments instead of single answers.',
        'Preference-based evaluation such as Chatbot Arena, where humans compare anonymous model outputs side by side and an Elo-style rating is computed from votes.',
      ] },
      { type: 'benchmarks', caption: 'Benchmarks in the index that still have headroom', select: (b) => b.saturationStatus === 'not-saturated' },
      { type: 'callout', title: 'How to read scores on BenchAtlas', text: 'Every benchmark page shows a saturation status and contamination risk next to its leaderboard. For model selection, weight not-saturated, low-contamination benchmarks most heavily, and use saturated ones only to rule out regressions.' },
    ],
    relatedBenchmarks: ['mmlu', 'gsm8k', 'humaneval', 'gpqa', 'lcb', 'swe-bench'],
    references: [
      { title: 'Measuring Massive Multitask Language Understanding (MMLU), Hendrycks et al.', url: 'https://arxiv.org/abs/2009.03300' },
      { title: 'GPQA: A Graduate-Level Google-Proof Q&A Benchmark, Rein et al.', url: 'https://arxiv.org/abs/2311.12022' },
      { title: "Humanity's Last Exam, Phan et al.", url: 'https://arxiv.org/abs/2501.14249' },
      { title: 'FrontierMath, Glazer et al.', url: 'https://arxiv.org/abs/2411.04872' },
      { title: 'LiveBench: A Challenging, Contamination-Free LLM Benchmark', url: 'https://arxiv.org/abs/2406.19314' },
      { title: 'Chatbot Arena: An Open Platform for Evaluating LLMs by Human Preference', url: 'https://arxiv.org/abs/2403.04132' },
    ],
  },
  {
    slug: 'agentic-evaluation',
    title: 'Why SWE-Bench and WebArena Matter',
    kicker: 'Methodology',
    date: '2026-07-12',
    readingMinutes: 7,
    excerpt:
      'Moving beyond static multiple-choice questions, agentic benchmarks test real-world software engineering and web navigation. We break down the heavy compute requirements and scaffold-dependency that make these evaluations uniquely challenging.',
    keyTakeaways: [
      'Agentic benchmarks score whether a model completes a task end to end, not whether it picks the right letter.',
      'Results depend heavily on the scaffold (tools, retries, context management), so a score belongs to a model and a harness together.',
      'SWE-bench Verified uses a human-validated subset to remove unsolvable or under-specified tasks.',
      'Running these evaluations is expensive: containers, long trajectories and many tokens per task.',
    ],
    body: [
      { type: 'h2', text: 'From answers to outcomes' },
      { type: 'p', text: 'Classic benchmarks check one model output against a reference answer. Agentic benchmarks put the model in an environment (a code repository, a browser, a set of APIs) and check the final state. SWE-bench asks a model to resolve a real GitHub issue so that the repository\'s hidden tests pass. WebArena asks it to complete tasks such as editing a CMS page or placing an order on self-hosted replicas of real websites.' },
      { type: 'p', text: 'This shift matters because it measures what deployments actually need: planning, tool use, recovering from errors, and keeping track of long context, rather than recall of a single fact.' },
      { type: 'benchmarks', caption: 'Agentic and tool-use benchmarks in the index', select: (b) => b.category === 'agents' || b.category === 'agentic-tool-use' || b.slug === 'swe-bench' || b.slug === 'webarena' || b.slug === 'bfcl' },
      { type: 'h2', text: 'The scaffold problem' },
      { type: 'p', text: 'The same base model can post very different SWE-bench numbers depending on the agent framework around it: how files are retrieved, whether the model can run tests, how many attempts are allowed, and how the trajectory is summarised when it outgrows the context window. Comparing a "model" score across papers is often really comparing scaffolds.' },
      { type: 'list', items: [
        'Always record the harness, tool set and attempt budget next to an agentic score.',
        'Prefer pass@1 with a fixed, public scaffold when ranking models against each other.',
        'Report cost per resolved task: two systems with equal accuracy can differ in tokens spent by an order of magnitude.',
      ] },
      { type: 'h2', text: 'Data quality and Verified subsets' },
      { type: 'p', text: 'The original SWE-bench test set contains 2,294 issues drawn from 12 popular Python repositories. Some tasks turned out to be under-specified, or their tests checked behaviour the issue never described. SWE-bench Verified is a 500-task subset that human annotators confirmed to be solvable from the issue text, and it has become the default reference number.' },
      { type: 'callout', title: 'Practical guidance', text: 'If you are choosing a model for coding agents, look at SWE-bench Verified together with a fresh coding set such as LiveCodeBench. One tells you about repository-scale work, the other about raw problem-solving on problems the model cannot have seen.' },
    ],
    relatedBenchmarks: ['swe-bench', 'webarena', 'bfcl', 'lcb'],
    references: [
      { title: 'SWE-bench: Can Language Models Resolve Real-World GitHub Issues?, Jimenez et al.', url: 'https://arxiv.org/abs/2310.06770' },
      { title: 'Introducing SWE-bench Verified (OpenAI)', url: 'https://openai.com/index/introducing-swe-bench-verified/' },
      { title: 'WebArena: A Realistic Web Environment for Building Autonomous Agents, Zhou et al.', url: 'https://arxiv.org/abs/2307.13854' },
      { title: 'Berkeley Function-Calling Leaderboard', url: 'https://gorilla.cs.berkeley.edu/leaderboard.html' },
    ],
  },
  {
    slug: 'memorization-vs-reasoning',
    title: 'Memorization vs. Reasoning',
    kicker: 'Data Contamination',
    date: '2026-06-05',
    readingMinutes: 8,
    excerpt:
      'Are frontier models actually reasoning, or simply interpolating memorized training data? Our analysis of LiveCodeBench and adversarial AIME sets reveals the fragile line between true capability and data leakage.',
    keyTakeaways: [
      'Contamination happens when test items, or close paraphrases of them, appear in training data.',
      'Fresh-split studies (GSM1k) and perturbation studies (GSM-Symbolic) show that some score gains do not survive new or slightly altered questions.',
      'Time-stamped benchmarks such as LiveCodeBench let you score models only on problems published after their training cutoff.',
      'High contamination risk does not prove cheating; it means the score cannot be taken at face value.',
    ],
    body: [
      { type: 'h2', text: 'How contamination creeps in' },
      { type: 'p', text: 'Public benchmarks live on GitHub, in papers, on forums and in blog posts that walk through solutions. Web-scale pre-training corpora inevitably pick some of this up. Even when exact test items are filtered out, paraphrases, translations and worked solutions can slip through, and they are much harder to detect with n-gram overlap checks.' },
      { type: 'benchmarks', caption: 'Benchmarks in the index flagged as high contamination risk', select: (b) => b.contaminationRisk === 'high' },
      { type: 'h2', text: 'Two ways to test for it' },
      { type: 'p', text: 'Fresh splits: write a new test set that matches the original in difficulty and style, then compare scores. Scale AI\'s GSM1k mirrored GSM8K this way, and several model families scored noticeably lower on the new problems, which is consistent with overfitting to the public set.' },
      { type: 'p', text: 'Perturbations: keep the reasoning identical but change surface details. Apple\'s GSM-Symbolic templated GSM8K problems so that names and numbers vary. Model accuracy fluctuated across variants of the same problem and dropped sharply when an irrelevant clause was added, which suggests pattern matching rather than robust reasoning.' },
      { type: 'h2', text: 'Time as a defence' },
      { type: 'p', text: 'LiveCodeBench collects problems from competitive-programming sites together with their release dates. Scoring a model only on problems released after its training cutoff gives a contamination-free estimate, and comparing scores before and after the cutoff gives a direct measure of how much memorisation was inflating the number.' },
      { type: 'benchmarks', caption: 'Low-contamination benchmarks in the index', select: (b) => b.contaminationRisk === 'low' },
      { type: 'callout', title: 'See the full picture', text: 'The Contamination Matrix maps contamination risk for every benchmark and model in the index in one heat-map.' },
    ],
    relatedBenchmarks: ['gsm8k', 'lcb', 'aime', 'humaneval-plus'],
    references: [
      { title: 'A Careful Examination of LLM Performance on Grade School Arithmetic (GSM1k), Zhang et al.', url: 'https://arxiv.org/abs/2405.00332' },
      { title: 'GSM-Symbolic: Understanding the Limitations of Mathematical Reasoning in LLMs, Mirzadeh et al.', url: 'https://arxiv.org/abs/2410.05229' },
      { title: 'LiveCodeBench: Holistic and Contamination Free Evaluation of LLMs for Code, Jain et al.', url: 'https://arxiv.org/abs/2403.07974' },
      { title: 'Benchmark Data Contamination of Large Language Models: A Survey', url: 'https://arxiv.org/abs/2406.04244' },
    ],
  },
  {
    slug: 'end-of-mmlu',
    title: 'The End of MMLU',
    kicker: 'Opinion',
    date: '2026-05-18',
    readingMinutes: 6,
    excerpt:
      "For three years, MMLU was the gold standard for comparing general capabilities. With scores clustered at 88-90%, it now serves only to measure the quality of a model's pre-training data mixture, not its reasoning capability.",
    keyTakeaways: [
      'MMLU spans 57 subjects with roughly 14k four-option test questions and was the default "general knowledge" number from 2021 onward.',
      'Audits (MMLU-Redux) found a meaningful share of questions with wrong or ambiguous labels, concentrated in some subjects.',
      'With the frontier clustered near the top, MMLU differences are within noise.',
      'MMLU-Pro (10 options, more reasoning) and GPQA are better general-knowledge signals today.',
    ],
    body: [
      { type: 'h2', text: 'A great benchmark that did its job' },
      { type: 'p', text: 'When Hendrycks et al. released MMLU, the best models were barely above chance on many subjects. It measured something real: broad academic knowledge across 57 subjects, from elementary mathematics to professional law. For several years it was the first number in every model card.' },
      { type: 'h2', text: 'Why it no longer separates models' },
      { type: 'p', text: 'Frontier models now cluster at the top of the scale, close to the estimated expert-human level. At that point the remaining errors are a mix of genuinely hard items and items whose labels are wrong. The MMLU-Redux audit found error rates that vary widely by subject, high enough in some subsets that a "perfect" model would be marked wrong.' },
      { type: 'benchmarks', caption: 'Knowledge benchmarks in the index', select: (b) => b.category === 'knowledge' },
      { type: 'h2', text: 'What to use instead' },
      { type: 'list', items: [
        'MMLU-Pro: ten answer options instead of four and more reasoning-heavy questions; scores drop substantially and spread out again.',
        'GPQA Diamond: graduate-level science questions where experts reach about 65% and skilled non-experts with web access do far worse.',
        "Humanity's Last Exam: a crowd-sourced, expert-written frontier set designed to stay unsaturated for longer.",
      ] },
      { type: 'callout', title: 'Our take', text: 'Keep reporting MMLU for continuity and as a sanity check, but stop using it to rank frontier models. A 0.5-point MMLU difference is not evidence of anything.' },
    ],
    relatedBenchmarks: ['mmlu', 'gpqa', 'truthfulqa', 'triviaqa'],
    references: [
      { title: 'Measuring Massive Multitask Language Understanding, Hendrycks et al.', url: 'https://arxiv.org/abs/2009.03300' },
      { title: 'Are We Done with MMLU? (MMLU-Redux), Gema et al.', url: 'https://arxiv.org/abs/2406.04127' },
      { title: 'MMLU-Pro: A More Robust and Challenging Multi-Task Language Understanding Benchmark, Wang et al.', url: 'https://arxiv.org/abs/2406.01574' },
      { title: 'GPQA: A Graduate-Level Google-Proof Q&A Benchmark', url: 'https://arxiv.org/abs/2311.12022' },
    ],
  },
];

export const RESEARCH_MAP = new Map(RESEARCH_ARTICLES.map((a) => [a.slug, a]));
