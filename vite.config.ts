import { defineConfig, loadEnv, type Connect, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { Readable } from 'node:stream';
import type { ReadableStream as NodeStream } from 'node:stream/web';
import { NAME } from './shared/brand.ts';

// Runs api/claude.ts while you develop, the way Vercel runs it once the site is online.
function localApi(): Plugin {
  const handler = (load: () => Promise<{ default: { fetch(r: Request): Promise<Response> } }>): Connect.NextHandleFunction =>
    async (req, res, next) => {
      if (!req.url?.startsWith('/api/claude')) return next();
      try {
        const stop = new AbortController();
        res.on('close', () => stop.abort());
        const body = req.method === 'POST' ? (Readable.toWeb(req) as unknown as BodyInit) : undefined;
        const request = new Request(`http://${req.headers.host}${req.url}`, {
          method: req.method, headers: req.headers as Record<string, string>, body, signal: stop.signal, duplex: 'half',
        } as RequestInit);
        const reply = await (await load()).default.fetch(request);
        res.writeHead(reply.status, Object.fromEntries(reply.headers));
        if (reply.body) Readable.fromWeb(reply.body as unknown as NodeStream).on('error', () => res.end()).pipe(res);
        else res.end();
      } catch (error) { next(error); }
    };
  return {
    name: 'local-api',
    configureServer(server) {
      server.middlewares.use(handler(() => server.ssrLoadModule('/api/claude.ts') as never));
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), ['ANTHROPIC_', 'CLAUDE_']);
  for (const [key, value] of Object.entries(env)) process.env[key] ??= value; // for the local server only, never the browser
  return {
    base: './',
    build: { cssTarget: ['chrome123', 'safari17.5', 'firefox121'] }, // keeps light-dark() as written, which the themes rely on
    plugins: [react(), localApi(), { name: 'app-name', transformIndexHtml: (html: string) => html.replaceAll('%NAME%', NAME) }],
  };
});
