import fs from 'node:fs';
import path from 'node:path';
import type { IncomingMessage, ServerResponse } from 'node:http';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import dotenv from 'dotenv';
import { defineConfig, type Plugin } from 'vite';
import {
  organizeItineraryOnServer,
  swapStopOnServer,
} from './server/application/geminiItineraryService.ts';
import { loadServerEnv } from './server/config/env.ts';
import {
  createPostJsonHandler,
  sendJson,
  type NodeHttpRequest,
} from './server/http/nodeAdapter.ts';

function loadLocalEnvFiles(rootDir: string): void {
  const candidates = ['.env.local', '.env'];
  for (const filename of candidates) {
    const fullPath = path.resolve(rootDir, filename);
    if (fs.existsSync(fullPath)) {
      dotenv.config({ path: fullPath, override: false });
    }
  }
}

/**
 * Local development middleware mounting the exact same stateless API handlers
 * deployed as Vercel Serverless Functions under `/api/*`.
 */
function localApiMiddlewarePlugin(): Plugin {
  const organizeHandler = createPostJsonHandler(organizeItineraryOnServer);
  const swapHandler = createPostJsonHandler(swapStopOnServer);

  return {
    name: 'rotakarton-local-api',
    configureServer(server) {
      loadLocalEnvFiles(server.config.root);

      server.middlewares.use(
        async (req: IncomingMessage, res: ServerResponse, next) => {
          const pathname = (req.url ?? '').split('?')[0];

          if (pathname === '/api/health') {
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
            return;
          }

          if (pathname === '/api/gemini/organize') {
            await organizeHandler(req as NodeHttpRequest, res);
            return;
          }

          if (pathname === '/api/gemini/swap') {
            await swapHandler(req as NodeHttpRequest, res);
            return;
          }

          next();
        },
      );
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), localApiMiddlewarePlugin()],
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, 'src'),
    },
  },
  build: {
    sourcemap: false,
    chunkSizeWarningLimit: 650,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes('node_modules')) return undefined;
          if (id.includes('firebase')) return 'vendor-firebase';
          if (id.includes('leaflet')) return 'vendor-leaflet';
          if (id.includes('recharts') || id.includes('d3-')) {
            return 'vendor-charts';
          }
          if (id.includes('lucide-react') || id.includes('sonner')) {
            return 'vendor-ui';
          }
          if (id.includes('react-dom') || id.includes('/react/')) {
            return 'vendor-react';
          }
          return undefined;
        },
      },
    },
  },
  server: {
    port: 3000,
    strictPort: false,
  },
});
