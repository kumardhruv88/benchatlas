// ─────────────────────────────────────────────────────────────────────────────
// BenchAtlas — Groq client (server-only)
// Groq exposes an OpenAI-compatible Chat Completions API, so plain fetch is
// enough; no SDK dependency.
// ─────────────────────────────────────────────────────────────────────────────

const GROQ_URL = 'https://api.groq.com/openai/v1/chat/completions';

export const GROQ_CHAT_MODEL = process.env.GROQ_CHAT_MODEL || 'openai/gpt-oss-120b';

export interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export class GroqError extends Error {
  constructor(message: string, public status: number) {
    super(message);
  }
}

export function hasGroqKey() {
  return Boolean(process.env.GROQ_API_KEY);
}

export async function groqChat(opts: {
  model: string;
  messages: ChatMessage[];
  maxTokens?: number;
  temperature?: number;
}): Promise<{ content: string; outputTokens?: number }> {
  const key = process.env.GROQ_API_KEY;
  if (!key) throw new GroqError('GROQ_API_KEY is not configured', 503);

  const res = await fetch(GROQ_URL, {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: opts.model,
      messages: opts.messages,
      max_completion_tokens: opts.maxTokens ?? 1024,
      temperature: opts.temperature ?? 0.7,
    }),
    signal: AbortSignal.timeout(55_000),
    cache: 'no-store',
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = data?.error?.message ?? `Groq request failed (${res.status})`;
    throw new GroqError(msg, res.status);
  }

  let content: string = data?.choices?.[0]?.message?.content ?? '';
  // Reasoning models (e.g. Qwen3) may inline their chain of thought
  content = content.replace(/<think>[\s\S]*?<\/think>/g, '').trim();
  return { content, outputTokens: data?.usage?.completion_tokens };
}
