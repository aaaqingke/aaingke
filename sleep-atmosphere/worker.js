const allowedOrigin = 'https://quiet-night-sleep.pages.dev';
const corsHeaders = {
  'Access-Control-Allow-Origin': allowedOrigin,
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
  'Access-Control-Max-Age': '86400',
  'Vary': 'Origin'
};

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }
  });
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get('Origin');
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: corsHeaders });
    if (origin !== allowedOrigin) return json({ error: 'origin_not_allowed' }, 403);
    const url = new URL(request.url);
    if (url.pathname !== '/api/track' || request.method !== 'POST') return json({ error: 'not_found' }, 404);

    let payload;
    try { payload = await request.json(); } catch { return json({ error: 'invalid_json' }, 400); }
    const { sessionId, event } = payload ?? {};
    if (typeof sessionId !== 'string' || !/^[0-9a-f-]{36}$/i.test(sessionId)) return json({ error: 'invalid_session' }, 400);
    if (!['page_view', 'click', 'page_end'].includes(event)) return json({ error: 'invalid_event' }, 400);

    const db = env.DB;
    if (!db) return json({ error: 'database_not_bound' }, 503);
    const now = new Date().toISOString();
    if (event === 'page_view') {
      await db.prepare('INSERT OR IGNORE INTO visits (session_id, started_at, updated_at) VALUES (?, ?, ?)')
        .bind(sessionId, now, now).run();
    } else if (event === 'click') {
      await db.prepare('INSERT INTO visits (session_id, started_at, clicked, updated_at) VALUES (?, ?, 1, ?) ON CONFLICT(session_id) DO UPDATE SET clicked = 1, updated_at = excluded.updated_at')
        .bind(sessionId, now, now).run();
    } else {
      const seconds = Math.max(0, Math.min(86400, Math.round(Number(payload.seconds) || 0)));
      await db.prepare('INSERT INTO visits (session_id, started_at, duration_seconds, updated_at) VALUES (?, ?, ?, ?) ON CONFLICT(session_id) DO UPDATE SET duration_seconds = MAX(duration_seconds, excluded.duration_seconds), updated_at = excluded.updated_at')
        .bind(sessionId, now, seconds, now).run();
    }
    return json({ ok: true }, 202);
  }
};
// Cloudflare Workers Builds deployment trigger (2026-12-08)
