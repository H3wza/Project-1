import { defineConfig, loadEnv, type Connect, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { Readable } from 'node:stream';
import type { ReadableStream as NodeStream } from 'node:stream/web';
import { readdirSync, readFileSync } from 'node:fs';
import { NAME, SITE } from './shared/brand.ts';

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

// The licences of everything that ends up in the app ask to travel with it, so the build puts them in licenses.txt.
function licences(): Plugin {
  const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8').trim(), line = `\n\n${'='.repeat(72)}\n\n`;
  return {
    name: 'licences', apply: 'build',
    generateBundle() {
      const lock = JSON.parse(read('./package-lock.json')) as { packages: Record<string, { dev?: boolean; version?: string; license?: string }> };
      const parts = Object.entries(lock.packages).filter(([at, p]) => at && !p.dev).map(([at, p]) => {
        let files: string[] = []; try { files = readdirSync(new URL(`./${at}/`, import.meta.url)).filter(f => /^(licen[cs]e|notice)/i.test(f)); } catch { /* not for this computer, so not in the app either */ return ''; }
        return [`${at.split('node_modules/').pop()} ${p.version} (${p.license})`, ...files.map(f => read(`./${at}/${f}`))].join('\n\n');
      }).filter(Boolean);
      this.emitFile({ type: 'asset', fileName: 'licenses.txt', source: [`Work by others in ${NAME}, and its licences.`, read('./THIRD-PARTY.md'), read('./src/fonts/OFL.txt'), ...parts].join(line) + '\n' });
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), ['ANTHROPIC_', 'CLAUDE_']);
  for (const [key, value] of Object.entries(env)) process.env[key] ??= value; // for the local server only, never the browser
  return {
    base: './',
    build: { cssTarget: ['chrome123', 'safari17.5', 'firefox121'] }, // keeps light-dark() as written, which the themes rely on
    plugins: [react(), localApi(), licences(), { name: 'app-name', transformIndexHtml: (html: string) => html.replaceAll('%NAME%', NAME).replaceAll('%SITE%', SITE) }],
  };
});
