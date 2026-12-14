import { NextResponse } from 'next/server';
import { groqChat, GroqError, GROQ_CHAT_MODEL, hasGroqKey, type ChatMessage } from '@/lib/groq';

export const maxDuration = 60;

const SYSTEM_PROMPT = `You are a helpful, expert AI research assistant embedded inside BenchAtlas, an open platform for tracking LLM benchmarks and capabilities.
Your goal is to answer user questions about research papers, machine learning benchmarks, LLM performance, and general AI topics.
Keep your answers concise, accurate, and formatted clearly in markdown.
If you don't know the answer, admit it politely.
Do not hallucinate benchmark scores.`;

const MAX_MESSAGES = 20;
const MAX_CHARS = 4000;

export async function POST(req: Request) {
  if (!hasGroqKey()) {
    return NextResponse.json(
      { error: 'AI assistant is not configured: add GROQ_API_KEY to the environment.' },
      { status: 503 }
    );
  }

  let messages: unknown;
  try {
    ({ messages } = await req.json());
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }
  if (!Array.isArray(messages) || messages.length === 0) {
    return NextResponse.json({ error: 'Invalid messages format' }, { status: 400 });
  }

  const history: ChatMessage[] = messages
    .slice(-MAX_MESSAGES)
    .filter((m): m is { role: string; content: string } =>
      typeof m === 'object' && m !== null && typeof (m as { content?: unknown }).content === 'string')
    .map((m) => ({
      role: m.role === 'user' ? 'user' : 'assistant',
      content: m.content.slice(0, MAX_CHARS),
    }));

  try {
    const { content } = await groqChat({
      model: GROQ_CHAT_MODEL,
      messages: [{ role: 'system', content: SYSTEM_PROMPT }, ...history],
      maxTokens: 1024,
      temperature: 0.6,
    });
    return NextResponse.json({ reply: content || "I'm sorry, I couldn't generate a response." });
  } catch (err) {
    const status = err instanceof GroqError ? err.status : 500;
    const message = err instanceof Error ? err.message : 'Chat completion failed';
    console.error('Chat API Error:', message);
    return NextResponse.json({ error: message }, { status: status === 429 ? 429 : 502 });
  }
}
