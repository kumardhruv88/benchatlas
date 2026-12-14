import { NextResponse } from 'next/server';
import { ARENA_MAX_PROMPT_CHARS, ARENA_MODEL_IDS } from '@/lib/arena/models';
import { groqChat, GroqError, hasGroqKey } from '@/lib/groq';

export const maxDuration = 60;

// Best-effort per-instance rate limit (serverless instances don't share memory;
// use a KV store such as Upstash for a hard limit).
const WINDOW_MS = 60_000;
const MAX_PER_WINDOW = 20;
const hits = new Map<string, number[]>();

function limited(ip: string) {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  recent.push(now);
  hits.set(ip, recent);
  if (hits.size > 5000) hits.clear();
  return recent.length > MAX_PER_WINDOW;
}

export async function POST(req: Request) {
  if (!hasGroqKey()) {
    return NextResponse.json(
      { error: 'Arena is not configured: add GROQ_API_KEY to the environment.' },
      { status: 503 }
    );
  }

  const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'local';
  if (limited(ip)) {
    return NextResponse.json({ error: 'Too many requests. Please wait a minute and try again.' }, { status: 429 });
  }

  let body: { model?: unknown; prompt?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const { model, prompt } = body;
  if (typeof model !== 'string' || !ARENA_MODEL_IDS.has(model)) {
    return NextResponse.json({ error: 'Unknown model' }, { status: 400 });
  }
  if (typeof prompt !== 'string' || !prompt.trim() || prompt.length > ARENA_MAX_PROMPT_CHARS) {
    return NextResponse.json({ error: `Prompt must be 1–${ARENA_MAX_PROMPT_CHARS} characters` }, { status: 400 });
  }

  const started = Date.now();
  try {
    const res = await groqChat({
      model,
      messages: [{ role: 'user', content: prompt }],
      maxTokens: 1024,
      temperature: 0.7,
    });
    return NextResponse.json({
      reply: res.content || '(empty response)',
      latencyMs: Date.now() - started,
      outputTokens: res.outputTokens,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Inference failed';
    console.error('Arena inference error:', model, message);
    const status = err instanceof GroqError && err.status === 429 ? 429 : 502;
    return NextResponse.json({ error: `This model is unavailable right now (${message.slice(0, 160)})` }, { status });
  }
}
