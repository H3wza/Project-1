// The only part of the app that knows the secret key. It runs on the server, never in the browser.
//   GET  says whether live AI is switched on.
//   POST takes a Task and streams Claude's reply back, one JSON line at a time.
import Anthropic from '@anthropic-ai/sdk';
import { checkTask } from '../shared/check.js';
import { promptFor } from '../shared/prompts.js';
import type { AiError, Line } from '../shared/types.js';

const MODEL = process.env.CLAUDE_MODEL || 'claude-opus-5-6';
const HOUR = 3_600_000;
const LIMITS = { ideas: 12, picture: 45, help: 40, photo: 20 }; // for each visitor, each hour

// A light brake on heavy use. Each server copy counts on its own, so also set a monthly spend limit in the Claude Console.
const visits = new Map<string, number[]>();
function tooMany(who: string, limit: number): boolean {
  const now = Date.now();
  if (visits.size > 5000) for (const [key, times] of visits) if (now - times.at(-1)! > HOUR) visits.delete(key);
  const recent = (visits.get(who) ?? []).filter(t => now - t < HOUR);
  if (recent.length >= limit) return true;
  visits.set(who, [...recent, now]);
  return false;
}

const fail = (error: AiError, status: number) => Response.json({ error }, { status });

function reason(error: unknown): AiError {
  if (error instanceof Anthropic.AuthenticationError || error instanceof Anthropic.PermissionDeniedError || error instanceof Anthropic.NotFoundError) return 'setup';
  if (error instanceof Anthropic.RateLimitError) return 'busy';
  if (error instanceof Anthropic.APIConnectionError) return 'busy';
  if (error instanceof Anthropic.APIError) return error.status === 402 ? 'setup' : (error.status ?? 500) >= 500 ? 'busy' : 'failed';
  return 'failed';
}

async function answer(request: Request): Promise<Response> {
  const ready = !!process.env.ANTHROPIC_API_KEY;
  if (request.method === 'GET') return Response.json({ ready }, { headers: { 'cache-control': 'no-store' } });
  if (request.method !== 'POST') return fail('failed', 405);
  if (!ready) return fail('no_key', 503);

  // Other websites may not spend this key. Browsers always send an origin with a POST, so a request without one does not come from a page.
  const origin = request.headers.get('origin');
  const host = request.headers.get('x-forwarded-host') ?? request.headers.get('host');
  if (!origin || !URL.canParse(origin) || new URL(origin).host !== host) return fail('failed', 403);

  const body = await request.text().catch(() => '');
  let raw: unknown = null;
  if (body.length <= 1_250_000) try { raw = JSON.parse(body); } catch { /* handled below */ }
  if (body.length > 12_000 && (raw as { task?: unknown } | null)?.task !== 'photo') raw = null; // only a photo may be big
  const task = checkTask(raw);
  if (!task) return fail('failed', 400);

  const who = request.headers.get('x-real-ip') ?? request.headers.get('x-forwarded-for')?.split(',')[0].trim() ?? 'local';
  if (tooMany(`${task.task}:${who}`, LIMITS[task.task])) return fail('too_many', 429);

  const stop = new AbortController();
  request.signal?.addEventListener('abort', () => stop.abort(), { once: true });
  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    async start(out) {
      const send = (line: Line) => { try { out.enqueue(encoder.encode(JSON.stringify(line) + '\n')); } catch { stop.abort(); } };
      send({ wait: true });
      const pulse = setInterval(() => send({ wait: true }), 5000); // Claude can think silently, so show that the line is alive
      try {
        const reply = new Anthropic().beta.messages.stream({
          model: MODEL,
          max_tokens: 16_000,
          output_config: { effort: 'low' }, // less silent thinking before the first idea appears
          betas: ['server-side-fallback-2026-07-01'],
          fallbacks: 'default', // if a safety check wrongly declines, another Claude model answers instead
          messages: [{ role: 'user', content: task.task === 'photo' ? [{ type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: task.image } }, { type: 'text', text: promptFor(task) }] : promptFor(task) }],
        }, { signal: stop.signal });
        for await (const event of reply)
          if (event.type === 'content_block_delta' && event.delta.type === 'text_delta') send({ t: event.delta.text });
        const { stop_reason } = await reply.finalMessage();
        send(stop_reason === 'refusal' ? { error: 'refused' } : { done: true });
      } catch (error) {
        if (!stop.signal.aborted) {
          console.error('Claude request failed:', error instanceof Error ? error.message : error);
          send({ error: reason(error) });
        }
      } finally {
        clearInterval(pulse);
        try { out.close(); } catch { /* the visitor already left */ }
      }
    },
    cancel() { stop.abort(); },
  });
  return new Response(stream, { headers: { 'content-type': 'application/x-ndjson; charset=utf-8', 'cache-control': 'no-store', 'x-accel-buffering': 'no' } });
}

export default { fetch: answer };
