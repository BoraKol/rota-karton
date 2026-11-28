import type { IncomingMessage, ServerResponse } from 'node:http';
import { loadServerEnv } from '../server/config/env.ts';
import { sendJson } from '../server/http/nodeAdapter.ts';

export default function handler(
  req: IncomingMessage,
  res: ServerResponse,
): void {
  if (req.method !== 'GET') {
    sendJson(res, 405, { error: 'Method Not Allowed' }, { Allow: 'GET' });
    return;
  }

  const env = loadServerEnv();
  sendJson(res, 200, {
    status: 'ok',
    service: 'rotakarton-api',
    aiConfigured: Boolean(env.geminiApiKey),
  });
}
