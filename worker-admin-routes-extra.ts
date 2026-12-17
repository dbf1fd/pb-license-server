// Extra admin routes the worker is missing. Wire these into the worker's router
// next to /api/admin/keys/revoke etc. Adjust table/column names to the real schema.

interface Env {
  DB: D1Database;
}

const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json' } });

const isAdmin = (req: Request, env: Env & { PB_ADMIN_KEY?: string }) =>
  !!env.PB_ADMIN_KEY && req.headers.get('X-Admin-Key') === env.PB_ADMIN_KEY;

// POST /api/admin/keys/delete  { key: string }
// Hard-deletes a key plus its audit trail entry.
async function handleAdminDeleteKey(req: Request, env: Env): Promise<Response> {
  const { key } = await req.json<{ key?: string }>();
  if (!key) return json({ ok: false, reason: 'missing_key' }, 400);

  const row = await env.DB.prepare('SELECT key_code FROM license_keys WHERE key_code = ?').bind(key).first();
  if (!row) return json({ ok: false, reason: 'not_found' }, 404);

  await env.DB.batch([
    env.DB.prepare('DELETE FROM license_keys WHERE key_code = ?').bind(key),
    env.DB
      .prepare("INSERT INTO audit_logs (action, key_code, detail, ts) VALUES ('admin_delete', ?, ?, ?)")
      .bind(key, 'ลบคีย์ถาวรโดยแอดมิน', Math.floor(Date.now() / 1000)),
  ]);

  return json({ ok: true, deleted: key });
}

// Router snippet:
//
// if (path === '/api/admin/keys/delete' && method === 'POST') {
//   if (!isAdmin(req, env)) return json({ ok: false, reason: 'unauthorized' }, 401);
//   return handleAdminDeleteKey(req, env);
// }
//
// Optional true freeze state (better than reusing revoked):
// ALTER TABLE license_keys ADD COLUMN frozen INTEGER NOT NULL DEFAULT 0;
// then activate/heartbeat checks must reject frozen = 1.
