// Where the saved games live online: one small file per child, in a private store. What arrives
// here is already locked in the browser with the family's own code (src/learn/cloud.ts), so this
// only ever sees a scrambled lump under a scrambled name: no names, no progress, no code.
//   GET /api/save?id=…   the file, with its version in `x-save-version` (404 when there is none)
//   PUT /api/save?id=…   write it; `x-save-version` must be the version it replaces, or `new`
// A write over a version that is no longer the newest is refused (409): the game reads again first.
import { BlobPreconditionFailedError, get, list, put } from '@vercel/blob';

const ID = /^[0-9a-f]{64}$/, MAX = 200_000, /** far more than one family needs, so nobody can fill the store */ FILES = 24;
const say = (status: number, body: BodyInit | null = null, headers: Record<string, string> = {}) => new Response(body, { status, headers: { 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', ...headers } });

export default {
  async fetch(req: Request): Promise<Response> {
    const id = new URL(req.url).searchParams.get('id') ?? '', path = `saves/${id}`;
    if (!ID.test(id)) return say(400);
    // only the game itself may ask
    const site = req.headers.get('sec-fetch-site'); if (site && site !== 'same-origin' && site !== 'none') return say(403);
    if (req.method === 'GET') {
      const r = await get(path, { access: 'private', useCache: false }); if (!r || r.statusCode !== 200) return say(404);
      return say(200, r.stream, { 'content-type': 'application/octet-stream', 'x-save-version': r.blob.etag.replace(/^W\//, '') });
    }
    if (req.method !== 'PUT') return say(405);
    const was = req.headers.get('x-save-version') ?? ''; if (!was) return say(400);
    const body = await req.arrayBuffer(); if (!body.byteLength) return say(400); if (body.byteLength > MAX) return say(413);
    const how = { access: 'private' as const, addRandomSuffix: false, contentType: 'application/octet-stream' };
    if (was === 'new') {
      const have = await list({ prefix: 'saves/', limit: FILES }); if (have.blobs.some((b) => b.pathname === path)) return say(409); if (have.blobs.length >= FILES) return say(507);
      const r = await put(path, body, how); return say(200, null, { 'x-save-version': r.etag });
    }
    try { const r = await put(path, body, { ...how, allowOverwrite: true, ifMatch: was }); return say(200, null, { 'x-save-version': r.etag }); }
    catch (e) { if (e instanceof BlobPreconditionFailedError) return say(409); throw e; }
  },
};
