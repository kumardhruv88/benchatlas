'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Loader2, RotateCcw, Send, Shuffle, Swords, Columns2, Trophy, Clock } from 'lucide-react';
import styles from './Arena.module.css';
import { ARENA_MODELS, ARENA_MAX_PROMPT_CHARS } from '@/lib/arena/models';

type Mode = 'battle' | 'side';
type Verdict = 'a' | 'b' | 'tie' | 'bad';

interface Side {
  model: string;
  reply?: string;
  error?: string;
  latencyMs?: number;
  loading: boolean;
}

interface Vote {
  a: string;
  b: string;
  verdict: Verdict;
  at: string;
  category?: string;
}

const STORAGE_KEY = 'benchatlas.arena.votes.v1';

const EXAMPLES: { label: string; prompt: string }[] = [
  { label: 'Coding', prompt: 'Write a Python function that returns the k most frequent words in a text, ignoring case and punctuation. Include a short explanation of its time complexity.' },
  { label: 'Math', prompt: 'A train leaves at 3:15 pm travelling 80 km/h. A second train leaves the same station at 4:00 pm on the same track at 100 km/h. When and where does the second train catch up? Show your reasoning.' },
  { label: 'Reasoning', prompt: 'Three boxes are labelled "apples", "oranges" and "mixed", and every label is wrong. You may take one fruit from one box. How do you relabel all boxes correctly?' },
  { label: 'Writing', prompt: 'Write a 120-word product announcement for a note-taking app that now works fully offline. Make it friendly but not cheesy.' },
  { label: 'Knowledge', prompt: 'Explain the difference between RLHF and DPO to a software engineer who knows basic ML, in under 200 words.' },
];

const modelName = (id: string) => ARENA_MODELS.find((m) => m.id === id)?.name ?? id;
const modelOrg = (id: string) => ARENA_MODELS.find((m) => m.id === id)?.org ?? '';

function pickTwo(): [string, string] {
  const ids = ARENA_MODELS.map((m) => m.id);
  const a = ids[Math.floor(Math.random() * ids.length)];
  let b = a;
  while (b === a) b = ids[Math.floor(Math.random() * ids.length)];
  return [a, b];
}

/** Elo with K=32 over the vote log. "Both bad" counts as a tie for rating purposes. */
function computeRatings(votes: Vote[]) {
  const r = new Map<string, { rating: number; games: number; wins: number }>();
  const get = (id: string) => r.get(id) ?? { rating: 1000, games: 0, wins: 0 };
  for (const v of votes) {
    const A = get(v.a), B = get(v.b);
    const ea = 1 / (1 + 10 ** ((B.rating - A.rating) / 400));
    const sa = v.verdict === 'a' ? 1 : v.verdict === 'b' ? 0 : 0.5;
    A.rating += 32 * (sa - ea);
    B.rating += 32 * ((1 - sa) - (1 - ea));
    A.games += 1; B.games += 1;
    if (v.verdict === 'a') A.wins += 1;
    if (v.verdict === 'b') B.wins += 1;
    r.set(v.a, A); r.set(v.b, B);
  }
  return Array.from(r.entries())
    .map(([id, s]) => ({ id, ...s }))
    .sort((x, y) => y.rating - x.rating);
}

async function ask(model: string, prompt: string): Promise<Partial<Side>> {
  try {
    const res = await fetch('/api/arena', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ model, prompt }),
    });
    const data = await res.json();
    if (!res.ok) return { error: data.error ?? `Request failed (${res.status})` };
    return { reply: data.reply, latencyMs: data.latencyMs };
  } catch {
    return { error: 'Network error' };
  }
}

export function Arena() {
  const [mode, setMode] = useState<Mode>('battle');
  const [pair, setPair] = useState<[string, string]>([ARENA_MODELS[0].id, ARENA_MODELS[1].id]);
  const [prompt, setPrompt] = useState('');
  const [category, setCategory] = useState<string | undefined>();
  const [sides, setSides] = useState<[Side, Side] | null>(null);
  const [verdict, setVerdict] = useState<Verdict | null>(null);
  const [votes, setVotes] = useState<Vote[]>([]);

  useEffect(() => {
    setPair(pickTwo());
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) setVotes(JSON.parse(saved));
    } catch { /* ignore corrupt storage */ }
  }, []);

  const ratings = useMemo(() => computeRatings(votes), [votes]);
  const busy = sides?.some((s) => s.loading) ?? false;
  const revealed = mode === 'side' || verdict !== null;

  const run = useCallback(async () => {
    const text = prompt.trim();
    if (!text || busy) return;
    const current = pair;
    setVerdict(null);
    setSides([{ model: current[0], loading: true }, { model: current[1], loading: true }]);
    await Promise.all(current.map(async (m, i) => {
      const result = await ask(m, text);
      setSides((prev) => {
        if (!prev) return prev;
        const next = [...prev] as [Side, Side];
        next[i] = { ...next[i], ...result, loading: false };
        return next;
      });
    }));
  }, [prompt, busy, pair]);

  const vote = (v: Verdict) => {
    if (!sides || verdict) return;
    setVerdict(v);
    const entry: Vote = { a: sides[0].model, b: sides[1].model, verdict: v, at: new Date().toISOString(), category };
    setVotes((prev) => {
      const next = [...prev, entry].slice(-1000);
      try { localStorage.setItem(STORAGE_KEY, JSON.stringify(next)); } catch { /* quota */ }
      return next;
    });
  };

  const newRound = () => {
    setSides(null);
    setVerdict(null);
    setPrompt('');
    setCategory(undefined);
    if (mode === 'battle') setPair(pickTwo());
  };

  const switchMode = (m: Mode) => {
    setMode(m);
    setSides(null);
    setVerdict(null);
    if (m === 'battle') setPair(pickTwo());
  };

  const canVote = sides && !busy && !verdict && sides.every((s) => s.reply);

  return (
    <div className={styles.arena}>
      <div className={styles.modes} role="tablist" aria-label="Arena mode">
        <button type="button" role="tab" aria-selected={mode === 'battle'} className={`${styles.mode} ${mode === 'battle' ? styles['mode--active'] : ''}`} onClick={() => switchMode('battle')}>
          <Swords size={14} aria-hidden="true" /> Blind battle
        </button>
        <button type="button" role="tab" aria-selected={mode === 'side'} className={`${styles.mode} ${mode === 'side' ? styles['mode--active'] : ''}`} onClick={() => switchMode('side')}>
          <Columns2 size={14} aria-hidden="true" /> Side by side
        </button>
      </div>

      {mode === 'side' && (
        <div className={styles.pickers}>
          {[0, 1].map((i) => (
            <label key={i} className={styles.picker}>
              <span>Model {i === 0 ? 'A' : 'B'}</span>
              <select
                value={pair[i]}
                onChange={(e) => setPair((p) => (i === 0 ? [e.target.value, p[1]] : [p[0], e.target.value]))}
                disabled={busy}
              >
                {ARENA_MODELS.map((m) => (
                  <option key={m.id} value={m.id}>{m.name} · {m.org}</option>
                ))}
              </select>
            </label>
          ))}
        </div>
      )}

      <form
        className={styles.composer}
        onSubmit={(e) => { e.preventDefault(); run(); }}
      >
        <textarea
          value={prompt}
          onChange={(e) => setPrompt(e.target.value.slice(0, ARENA_MAX_PROMPT_CHARS))}
          onKeyDown={(e) => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) run(); }}
          placeholder={mode === 'battle' ? 'Ask anything. Two anonymous models will answer, and you vote for the better one.' : 'Ask both models the same question…'}
          rows={3}
          aria-label="Prompt"
          disabled={busy}
        />
        <div className={styles.composer__bar}>
          <div className={styles.examples}>
            {EXAMPLES.map((ex) => (
              <button
                key={ex.label}
                type="button"
                className={styles.example}
                onClick={() => { setPrompt(ex.prompt); setCategory(ex.label); }}
                disabled={busy}
              >
                {ex.label}
              </button>
            ))}
          </div>
          <button type="submit" className={styles.send} disabled={!prompt.trim() || busy}>
            {busy ? <Loader2 size={14} className={styles.spin} aria-hidden="true" /> : <Send size={14} aria-hidden="true" />}
            {busy ? 'Generating' : 'Send'}
          </button>
        </div>
      </form>

      {sides && (
        <div className={styles.responses}>
          {sides.map((s, i) => {
            const label = i === 0 ? 'A' : 'B';
            const won = verdict === (i === 0 ? 'a' : 'b');
            return (
              <section key={label} className={`${styles.response} ${won ? styles['response--won'] : ''}`} aria-label={`Response ${label}`}>
                <header className={styles.response__head}>
                  <span className={styles.response__label}>Model {label}</span>
                  {revealed ? (
                    <span className={styles.response__model}>{modelName(s.model)} <em>{modelOrg(s.model)}</em></span>
                  ) : (
                    <span className={styles.response__hidden}>hidden until you vote</span>
                  )}
                  {s.latencyMs != null && revealed && (
                    <span className={styles.response__latency}><Clock size={11} aria-hidden="true" /> {(s.latencyMs / 1000).toFixed(1)}s</span>
                  )}
                </header>
                <div className={styles.response__body}>
                  {s.loading && <p className={styles.loading}><Loader2 size={14} className={styles.spin} aria-hidden="true" /> Thinking…</p>}
                  {s.error && <p className={styles.error}>{s.error}</p>}
                  {s.reply && <div className={styles.markdown}><ReactMarkdown remarkPlugins={[remarkGfm]}>{s.reply}</ReactMarkdown></div>}
                </div>
              </section>
            );
          })}
        </div>
      )}

      {sides && !busy && (
        <div className={styles.votebar}>
          {mode === 'battle' && !verdict && (
            canVote ? (
              <>
                <button type="button" onClick={() => vote('a')}>← A is better</button>
                <button type="button" onClick={() => vote('tie')}>Tie</button>
                <button type="button" onClick={() => vote('bad')}>Both are bad</button>
                <button type="button" onClick={() => vote('b')}>B is better →</button>
              </>
            ) : (
              <span className={styles.votebar__note}>One model failed to answer, so this round can&apos;t be scored.</span>
            )
          )}
          {verdict && <span className={styles.votebar__note}>Vote recorded. Models revealed above.</span>}
          <button type="button" className={styles.next} onClick={newRound}>
            {mode === 'battle' ? <><Shuffle size={13} aria-hidden="true" /> New battle</> : <><RotateCcw size={13} aria-hidden="true" /> Clear</>}
          </button>
        </div>
      )}

      <section className={styles.board} aria-labelledby="your-board">
        <div className={styles.board__head}>
          <h2 id="your-board"><Trophy size={14} aria-hidden="true" /> Your arena leaderboard</h2>
          {votes.length > 0 && (
            <button
              type="button"
              className={styles.reset}
              onClick={() => { if (confirm('Clear all your arena votes?')) { setVotes([]); localStorage.removeItem(STORAGE_KEY); } }}
            >
              Reset
            </button>
          )}
        </div>
        {ratings.length === 0 ? (
          <p className={styles.board__empty}>
            Vote in a few blind battles and your personal Elo ranking appears here. Votes are stored in this browser only.
          </p>
        ) : (
          <table className={styles.table}>
            <thead>
              <tr><th>#</th><th>Model</th><th className={styles.num}>Elo</th><th className={styles.num}>Battles</th><th className={styles.num}>Win rate</th></tr>
            </thead>
            <tbody>
              {ratings.map((r, i) => (
                <tr key={r.id}>
                  <td>{i + 1}</td>
                  <td>{modelName(r.id)} <span className={styles.org}>{modelOrg(r.id)}</span></td>
                  <td className={styles.num}>{Math.round(r.rating)}</td>
                  <td className={styles.num}>{r.games}</td>
                  <td className={styles.num}>{r.games ? `${Math.round((r.wins / r.games) * 100)}%` : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </div>
  );
}
