import type { IncomingMessage, ServerResponse } from 'node:http';
import { loadServerEnv } from '../config/env.ts';
import { HttpApiError, mapUpstreamAiError } from '../domain/errors.ts';
import { SlidingWindowRateLimiter } from './rateLimiter.ts';

const MAX_BODY_BYTES = 256 * 1024; // 256 KB strict JSON body limit

export type NodeHttpRequest = IncomingMessage & {
  body?: unknown;
};

let sharedLimiter: SlidingWindowRateLimiter | null = null;

function getRateLimiter(): SlidingWindowRateLimiter {
  if (!sharedLimiter) {
    const env = loadServerEnv();
    sharedLimiter = new SlidingWindowRateLimiter({
      maxRequests: env.rateLimitMaxRequests,
      windowMs: env.rateLimitWindowMs,
    });
  }
  return sharedLimiter;
}

export function extractClientIp(req: IncomingMessage): string {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.trim()) {
    return forwarded.split(',')[0].trim().slice(0, 64);
  }
  const realIp = req.headers['x-real-ip'];
  if (typeof realIp === 'string' && realIp.trim()) {
    return realIp.trim().slice(0, 64);
  }
  return (req.socket?.remoteAddress ?? 'unknown').slice(0, 64);
}

export function sendJson(
  res: ServerResponse,
  status: number,
  payload: Record<string, unknown>,
  extraHeaders?: Record<string, string>,
): void {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store, max-age=0');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  if (extraHeaders) {
    for (const [key, value] of Object.entries(extraHeaders)) {
      res.setHeader(key, value);
    }
  }
  res.end(JSON.stringify(payload));
}

export async function readJsonBody(
  req: NodeHttpRequest,
): Promise<Record<string, unknown>> {
  if (req.body !== undefined) {
    if (typeof req.body === 'string') {
      if (Buffer.byteLength(req.body, 'utf8') > MAX_BODY_BYTES) {
        throw new HttpApiError(413, 'İstek boyutu izin verilen sınırı aşıyor.');
      }
      try {
        const parsed: unknown = JSON.parse(req.body);
        if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
          return parsed as Record<string, unknown>;
        }
      } catch {
        throw new HttpApiError(400, 'Geçersiz JSON gövdesi.');
      }
      throw new HttpApiError(400, 'JSON nesnesi bekleniyor.');
    }

    if (
      req.body !== null &&
      typeof req.body === 'object' &&
      !Array.isArray(req.body)
    ) {
      return req.body as Record<string, unknown>;
    }
    throw new HttpApiError(400, 'Geçersiz JSON gövdesi.');
  }

  return new Promise<Record<string, unknown>>((resolve, reject) => {
    const chunks: Buffer[] = [];
    let totalBytes = 0;
    let settled = false;

    const fail = (err: HttpApiError) => {
      if (settled) return;
      settled = true;
      reject(err);
    };

    req.on('data', (chunk: Buffer | string) => {
      const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
      totalBytes += buf.byteLength;
      if (totalBytes > MAX_BODY_BYTES) {
        req.destroy();
        fail(new HttpApiError(413, 'İstek boyutu izin verilen sınırı aşıyor.'));
        return;
      }
      chunks.push(buf);
    });

    req.on('end', () => {
      if (settled) return;
      settled = true;
      if (chunks.length === 0) {
        resolve({});
        return;
      }
      try {
        const raw = Buffer.concat(chunks).toString('utf8');
        const parsed: unknown = JSON.parse(raw);
        if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
          resolve(parsed as Record<string, unknown>);
          return;
        }
        reject(new HttpApiError(400, 'JSON nesnesi bekleniyor.'));
      } catch {
        reject(new HttpApiError(400, 'Geçersiz JSON gövdesi.'));
      }
    });

    req.on('error', () => {
      fail(new HttpApiError(400, 'İstek gövdesi okunamadı.'));
    });
  });
}

function isAllowedOrigin(req: IncomingMessage): boolean {
  const origin = req.headers.origin;
  if (!origin) return true;

  const host = (
    (typeof req.headers['x-forwarded-host'] === 'string'
      ? req.headers['x-forwarded-host']
      : req.headers.host) ?? ''
  )
    .split(',')[0]
    .trim()
    .toLowerCase();

  if (!host) return false;

  try {
    const parsedOrigin = new URL(origin);
    return parsedOrigin.host.toLowerCase() === host;
  } catch {
    return false;
  }
}

function isJsonContentType(req: IncomingMessage): boolean {
  const contentType = req.headers['content-type'];
  if (typeof contentType !== 'string') return false;
  return contentType.toLowerCase().split(';')[0].trim() === 'application/json';
}

/**
 * Framework-agnostic Node HTTP adapter compatible with both Vercel Serverless Functions
 * and Vite's local dev server middleware.
 */
export function createPostJsonHandler(
  handler: (body: Record<string, unknown>) => Promise<Record<string, unknown>>,
): (req: NodeHttpRequest, res: ServerResponse) => Promise<void> {
  return async (req: NodeHttpRequest, res: ServerResponse): Promise<void> => {
    if (req.method !== 'POST') {
      sendJson(
        res,
        405,
        { error: 'Bu uç nokta yalnızca POST isteklerini kabul eder.' },
        { Allow: 'POST' },
      );
      return;
    }

    if (!isAllowedOrigin(req)) {
      sendJson(res, 403, {
        code: 'FORBIDDEN_ORIGIN',
        error: 'Bu kaynaktan yapılan istekler kabul edilmemektedir.',
      });
      return;
    }

    if (!isJsonContentType(req)) {
      sendJson(res, 415, {
        code: 'UNSUPPORTED_MEDIA_TYPE',
        error: 'İstek Content-Type başlığı application/json olmalıdır.',
      });
      return;
    }

    const clientIp = extractClientIp(req);
    const limit = getRateLimiter().check(clientIp);
    if (!limit.allowed) {
      sendJson(
        res,
        429,
        {
          code: 'RATE_LIMITED',
          error:
            'Çok fazla istek gönderildi. Lütfen kısa bir süre bekleyip tekrar deneyin.',
        },
        { 'Retry-After': String(limit.retryAfterSeconds) },
      );
      return;
    }

    try {
      const body = await readJsonBody(req);
      const data = await handler(body);
      sendJson(res, 200, data);
    } catch (error) {
      const mapped = mapUpstreamAiError(error);
      sendJson(res, mapped.status, {
        ...(mapped.code ? { code: mapped.code } : {}),
        ...(mapped.field ? { field: mapped.field } : {}),
        error: mapped.message,
      });
    }
  };
}
