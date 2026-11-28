export interface ServerEnvConfig {
  readonly geminiApiKey: string | null;
  readonly geminiModel: string;
  readonly rateLimitMaxRequests: number;
  readonly rateLimitWindowMs: number;
}

const DEFAULT_GEMINI_MODEL = 'gemini-3-flash-preview';
const DEFAULT_RATE_LIMIT_MAX = 20;
const DEFAULT_RATE_LIMIT_WINDOW_MS = 60_000;

function parsePositiveInt(raw: string | undefined, fallback: number): number {
  if (!raw) return fallback;
  const parsed = Number.parseInt(raw, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

/**
 * Loads server-only environment configuration strictly from `process.env`.
 * Never falls back to hardcoded API keys.
 */
export function loadServerEnv(): ServerEnvConfig {
  const rawKey = (process.env.GEMINI_API_KEY ?? '').trim();
  const geminiApiKey =
    rawKey && rawKey !== 'MY_GEMINI_API_KEY' ? rawKey : null;

  const geminiModel =
    (process.env.GEMINI_MODEL ?? '').trim() || DEFAULT_GEMINI_MODEL;

  return {
    geminiApiKey,
    geminiModel,
    rateLimitMaxRequests: parsePositiveInt(
      process.env.API_RATE_LIMIT_MAX_REQUESTS,
      DEFAULT_RATE_LIMIT_MAX,
    ),
    rateLimitWindowMs: parsePositiveInt(
      process.env.API_RATE_LIMIT_WINDOW_MS,
      DEFAULT_RATE_LIMIT_WINDOW_MS,
    ),
  };
}
