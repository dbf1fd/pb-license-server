// Discord interactions handler for Cloudflare Workers (hardened).
// Fixes: 3s ack window, duplicate deliveries, Discord API retry/timeout,
// always-answer error paths, raw-body signature verification.

interface Env {
  DISCORD_PUBLIC_KEY: string;
  DISCORD_BOT_TOKEN: string;
  IDEMPOTENCY: KVNamespace;
}

const enc = new TextEncoder();

const hexToBytes = (hex: string): Uint8Array => {
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i++) out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  return out;
};

async function verifyRequest(req: Request, publicKeyHex: string): Promise<{ body: string; valid: boolean }> {
  const sig = req.headers.get('X-Signature-Ed25519');
  const ts = req.headers.get('X-Signature-Timestamp');
  const body = await req.text();
  if (!sig || !ts) return { body, valid: false };
  try {
    const key = await crypto.subtle.importKey('raw', hexToBytes(publicKeyHex), { name: 'Ed25519' }, false, ['verify']);
    const valid = await crypto.subtle.verify('Ed25519', key, hexToBytes(sig), enc.encode(ts + body));
    return { body, valid };
  } catch {
    return { body, valid: false };
  }
}

async function discordFetch(url: string, init: RequestInit, tries = 3): Promise<Response> {
  for (let attempt = 1; ; attempt++) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 2500);
    try {
      const res = await fetch(url, { ...init, signal: ctrl.signal });
      if (res.status !== 429 && res.status < 500) return res;
      if (attempt === tries) return res;
      const wait = Number(res.headers.get('Retry-After') ?? '0.5') * 1000;
      await new Promise((r) => setTimeout(r, wait));
    } catch (err) {
      if (attempt === tries) throw err;
    } finally {
      clearTimeout(timer);
    }
  }
}

async function processInteraction(interaction: any, env: Env): Promise<void> {
  const base = `https://discord.com/api/v10/webhooks/${interaction.application_id}/${interaction.token}`;
  const post = (payload: unknown) =>
    discordFetch(base, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

  try {
    if (interaction.data?.name === 'support-ticket') {
      await post({
        content: 'เลือกบริการที่ต้องการ',
        components: [
          {
            type: 1,
            components: [
              { type: 2, style: 2, label: 'Reset HWID', custom_id: 'ticket_reset_hwid' },
              { type: 2, style: 2, label: 'ติดต่อแอดมิน', custom_id: 'ticket_other' },
            ],
          },
        ],
      });
      return;
    }

    // component interactions arrive with data.custom_id instead of data.name
    switch (interaction.data?.custom_id) {
      case 'ticket_reset_hwid':
        await post({ content: 'ส่ง HWID หรือคีย์ของคุณมาได้เลย แอดมินจะรีเซ็ตให้' });
        return;
      case 'ticket_other':
        await post({ content: 'พิมพ์รายละเอียดปัญหาที่ต้องการให้แอดมินช่วยได้เลย' });
        return;
    }

    await post({ content: 'ไม่รู้จักคำสั่งนี้' });
  } catch {
    await post({ content: 'เกิดข้อผิดพลาด ลองใหม่อีกครั้ง' }).catch(() => {});
  }
}

export default {
  async fetch(req: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    if (req.method !== 'POST') return new Response('not found', { status: 404 });

    const { body, valid } = await verifyRequest(req, env.DISCORD_PUBLIC_KEY);
    if (!valid) return new Response('Invalid request signature', { status: 401 });

    const interaction = JSON.parse(body);
    if (interaction.type === 1) return Response.json({ type: 1 }); // PING

    // Discord retries deliveries: never process the same interaction twice.
    const seen = await env.IDEMPOTENCY.get(`ix:${interaction.id}`);
    if (seen) return Response.json({ type: 5 });
    await env.IDEMPOTENCY.put(`ix:${interaction.id}`, '1', { expirationTtl: 900 });

    ctx.waitUntil(processInteraction(interaction, env));

    // Ack immediately: type 6 = defer update (components), type 5 = defer message (commands).
    return Response.json({ type: interaction.type === 3 ? 6 : 5 });
  },
};
