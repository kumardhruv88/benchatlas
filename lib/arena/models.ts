// ─────────────────────────────────────────────────────────────────────────────
// BenchAtlas — Arena model roster
// Open-weight chat models served through Hugging Face Inference Providers.
// Shared by the client (pickers) and the API route (allow-list), so a caller
// can never make the server proxy an arbitrary model id.
// ─────────────────────────────────────────────────────────────────────────────

export interface ArenaModel {
  id: string;      // Hugging Face repo id
  name: string;    // display name
  org: string;
}

export const ARENA_MODELS: ArenaModel[] = [
  { id: 'openai/gpt-oss-120b',               name: 'gpt-oss-120b',        org: 'OpenAI' },
  { id: 'deepseek-ai/DeepSeek-V3',           name: 'DeepSeek-V3',         org: 'DeepSeek' },
  { id: 'moonshotai/Kimi-K2-Instruct',       name: 'Kimi K2',             org: 'Moonshot AI' },
  { id: 'meta-llama/Llama-3.3-70B-Instruct', name: 'Llama 3.3 70B',       org: 'Meta' },
  { id: 'Qwen/Qwen2.5-72B-Instruct',         name: 'Qwen2.5 72B',         org: 'Alibaba' },
  { id: 'Qwen/Qwen3-32B',                    name: 'Qwen3 32B',           org: 'Alibaba' },
  { id: 'google/gemma-3-27b-it',             name: 'Gemma 3 27B',         org: 'Google' },
  { id: 'meta-llama/Llama-3.1-8B-Instruct',  name: 'Llama 3.1 8B',        org: 'Meta' },
];

export const ARENA_MODEL_IDS = new Set(ARENA_MODELS.map((m) => m.id));

export const ARENA_MAX_PROMPT_CHARS = 4000;
