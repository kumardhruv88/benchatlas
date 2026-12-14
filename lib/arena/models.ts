// ─────────────────────────────────────────────────────────────────────────────
// BenchAtlas — Arena model roster
// Chat models served by Groq. Shared by the client (pickers) and the API route
// (allow-list), so a caller can never make the server proxy an arbitrary model.
// Check what your key can use: GET https://api.groq.com/openai/v1/models
// ─────────────────────────────────────────────────────────────────────────────

export interface ArenaModel {
  id: string;      // Groq model id
  name: string;    // display name
  org: string;
}

export const ARENA_MODELS: ArenaModel[] = [
  { id: 'openai/gpt-oss-120b', name: 'gpt-oss-120b', org: 'OpenAI' },
  { id: 'openai/gpt-oss-20b',  name: 'gpt-oss-20b',  org: 'OpenAI' },
  { id: 'qwen/qwen3.8-27b',    name: 'Qwen3.8 27B',  org: 'Alibaba' },
  { id: 'allam-2-7b',          name: 'ALLaM 2 7B',   org: 'SDAIA' },
];

export const ARENA_MODEL_IDS = new Set(ARENA_MODELS.map((m) => m.id));

export const ARENA_MAX_PROMPT_CHARS = 4000;
