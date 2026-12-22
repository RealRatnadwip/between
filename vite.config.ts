import { defineConfig, loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import path from 'node:path';
import type { IncomingMessage, ServerResponse } from 'node:http';

function apiDevPlugin(serverEnv: Record<string, string>): Plugin {
  return {
    name: 'between-api-dev-middleware',
    configureServer(server) {
      // Populate server-side process.env from .env so API handlers see DATABASE_URL,
      // Spotify credentials, etc. without exposing non-VITE_ variables to the browser.
      for (const [key, value] of Object.entries(serverEnv)) {
        if (!(key in process.env) && value !== undefined) {
          process.env[key] = value;
        }
      }

      server.middlewares.use(async (req: IncomingMessage, res: ServerResponse, next) => {
        if (!req.url || !req.url.startsWith('/api/')) {
          return next();
        }
        try {
          const mod = await server.ssrLoadModule('/server/api.ts');
          const handler = mod.default as (request: Request) => Promise<Response>;

          const host = req.headers.host || 'localhost:5173';
          const url = new URL(req.url, `http://${host}`);

          const headers = new Headers();
          for (const [key, value] of Object.entries(req.headers)) {
            if (Array.isArray(value)) {
              for (const v of value) headers.append(key, v);
            } else if (typeof value === 'string') {
              headers.set(key, value);
            }
          }

          let body: BodyInit | undefined;
          if (req.method !== 'GET' && req.method !== 'HEAD') {
            const chunks: Buffer[] = [];
            for await (const chunk of req) {
              chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
            }
            if (chunks.length > 0) {
              body = Buffer.concat(chunks);
            }
          }

          const webRequest = new Request(url.toString(), {
            method: req.method,
            headers,
            body,
          });

          const webResponse = await handler(webRequest);
          res.statusCode = webResponse.status;

          webResponse.headers.forEach((value, key) => {
            if (key.toLowerCase() === 'set-cookie') {
              const existing = res.getHeader('set-cookie');
              if (!existing) {
                res.setHeader('set-cookie', [value]);
              } else if (Array.isArray(existing)) {
                res.setHeader('set-cookie', [...existing, value]);
              } else {
                res.setHeader('set-cookie', [String(existing), value]);
              }
            } else {
              res.setHeader(key, value);
            }
          });

          const contentType = webResponse.headers.get('content-type') || '';
          if (contentType.includes('text/event-stream') && webResponse.body) {
            const reader = webResponse.body.getReader();
            try {
              while (true) {
                const { done, value } = await reader.read();
                if (done) break;
                if (value) res.write(value);
              }
            } finally {
              res.end();
            }
            return;
          }

          const responseBuffer = Buffer.from(await webResponse.arrayBuffer());
          res.end(responseBuffer);
        } catch (err) {
          console.error('[between-api-dev]', err);
          res.statusCode = 500;
          res.setHeader('content-type', 'application/json');
          res.end(JSON.stringify({ error: 'Local API handler error.' }));
        }
      });
    },
  };
}

export default defineConfig(({ mode }) => {
  const serverEnv = loadEnv(mode, process.cwd(), '');
  return {
    plugins: [react(), tailwindcss(), apiDevPlugin(serverEnv)],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, './src'),
      },
    },
    server: {
      port: 5173,
      strictPort: false,
    },
  };
});
