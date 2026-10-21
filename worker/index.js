// Server for Settle på Cloudflare Workers: serverer appen (dist/, via ASSETS) og tar vare på delte rom i KV (ROOMS).
//   POST /api/rooms        kroppen er en STUA2-kode → { id }
//   GET  /api/rooms/<id>   → STUA2-koden
// id-en er en hash av koden (de første 60 bitene av SHA-256, 12 tegn i Crockford base32: uten I, L, O og U, så den er
// lett å lese og skrive av): samme rom gir samme id, og ingen kan skrive over et rom som andre har delt.
// Koden sjekkes før den lagres (STUA2, under 64 kB, pakkes ut til et rom med vegger og gulv), så lageret bare får rom. Uten KV-lager (ROOMS ikke satt opp) svarer API-et 503, og appen bruker
// den lange koden i stedet. Gratisplanen: 1 000 nye rom og 100 000 åpninger per døgn, 1 GB.
const MAX_CODE = 64 * 1024, MAX_ROOM = 1024 * 1024, ID = /^[0-9A-HJKMNP-TV-Z]{12}$/;
const B32 = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';

const json = (data, status = 200, extra = {}) => new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json; charset=utf-8', ...extra } });

async function idOf(code) {
  const h = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(code)));
  let n = 0n; for (const b of h.slice(0, 8)) n = (n << 8n) | BigInt(b);
  n >>= 4n; // 60 biter = 12 tegn à 5 biter
  let s = ''; for (let i = 0; i < 12; i++) { s = B32[Number(n & 31n)] + s; n >>= 5n; }
  return s;
}

// pakker ut koden og sjekker at det er et rom (og at den ikke blåser seg opp til mer enn 1 MB)
async function isRoom(code) {
  if (!code.startsWith('STUA2:') || code.length > MAX_CODE) return false;
  try {
    const b = atob(code.slice(6).replace(/-/g, '+').replace(/_/g, '/')), bytes = new Uint8Array(b.length);
    for (let i = 0; i < b.length; i++) bytes[i] = b.charCodeAt(i);
    const ds = new DecompressionStream('deflate-raw'), w = ds.writable.getWriter(); w.write(bytes); w.close();
    const reader = ds.readable.getReader(), parts = []; let size = 0;
    for (;;) { const { done, value } = await reader.read(); if (done) break; size += value.length; if (size > MAX_ROOM) { reader.cancel(); return false; } parts.push(value); }
    const all = new Uint8Array(size); let o = 0; parts.forEach(p => { all.set(p, o); o += p.length; });
    const room = JSON.parse(new TextDecoder().decode(all));
    return !!room && Array.isArray(room.w) && Array.isArray(room.f) && (!room.i || Array.isArray(room.i));
  } catch (_) { return false; }
}

async function api(request, env, path) {
  if (!env.ROOMS) return json({ error: 'no storage' }, 503);
  if (path === '/api/rooms' && request.method === 'POST') {
    const code = (await request.text()).trim();
    if (!(await isRoom(code))) return json({ error: 'not a room' }, 400);
    const id = await idOf(code);
    if ((await env.ROOMS.get(id)) === null) await env.ROOMS.put(id, code); // samme rom delt igjen: ingen ny skriving
    return json({ id }, 201);
  }
  const m = path.match(/^\/api\/rooms\/([^/]+)$/);
  if (m && request.method === 'GET') {
    if (!ID.test(m[1])) return json({ error: 'bad id' }, 400);
    const code = await env.ROOMS.get(m[1]);
    if (code === null) return json({ error: 'not found' }, 404);
    // et rom endrer seg aldri under samme id (id-en er en hash av innholdet), så det kan lagres for alltid
    return new Response(code, { headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'public, max-age=31536000, immutable' } });
  }
  return json({ error: 'not found' }, 404);
}

export default {
  async fetch(request, env) {
    const path = new URL(request.url).pathname;
    if (path.startsWith('/api/')) return api(request, env, path);
    return env.ASSETS.fetch(request);
  },
};
