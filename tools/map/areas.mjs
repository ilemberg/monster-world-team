// Takes the pictures for the maps of the parts of the world (src/world/areas.ts): the real thing seen
// straight from above, tile by tile, 1600 x 900. Use, with the built game on port 4173:
//   node tools/map/areas.mjs public/areas [id,id,...]        (all of them without a list)
// CDP=http://localhost:9333 uses a browser that has the game open already.
import { mkdirSync, writeFileSync } from 'fs';
const pw = await import(process.env.PLAYWRIGHT ?? 'playwright'), chromium = (pw.default ?? pw).chromium;
const DIR = process.argv[2], ONLY = process.argv[3]?.split(',');
/** nothing higher than this is in the picture: roofs of caves, clouds */
const CUT = { ski: 280, funpark: 170, dragons: 90, race: 75, dinos: 75, giants: 75, secret: 130, robots: 90, library: 90, under: 6.5, caves: 6, deep: 62, aqua: 15.5 };
/** dark places get more light, islands a clear blue sea */
const GAIN = { caves: 4, under: 2.1, deep: 1.7 }, SEA = ['beach', 'robots', 'library', 'race', 'dinos', 'giants', 'secret'];
let p, b; if (process.env.CDP) { b = await chromium.connectOverCDP(process.env.CDP); p = b.contexts()[0].pages().find((q) => q.url().includes('4173')); } else {
  b = await chromium.launch(); p = await b.newPage({ viewport: { width: 640, height: 360 } });
  await p.addInitScript(() => { window.__noLoop = true; localStorage['mw.who'] = 'Logan'; localStorage['mw.profile.Logan'] = JSON.stringify({ name: 'Logan', coins: 0, pet: { name: 'Caleb', stage: 'baby', xp: 0 }, turn: 0, items: {}, levels: {}, wear: {} }); });
  await p.goto('http://localhost:4173/?q=fast');
}
mkdirSync(DIR, { recursive: true });
const ready = async () => { await p.waitForFunction(() => window.game?.player, null, { timeout: 300000 }); await p.evaluate(() => { const g = game; g.guide.clearAll(); g.sharedSky.update = () => {}; g.weather.set({ want: 0, snowy: false, storm: false }); g.year.turn(true, 6); g.year.ease(1e3); g.sim(0.5, {}); g.city.skipTime(((0.32 - g.city.timeOfDay + 1) % 1) * 1200); }); };
await ready();
const all = await p.evaluate(() => game.worldMap.areas.map((a) => ({ id: a.id, room: a.room ?? null })));
for (const { id, room } of all) {
  if (ONLY && !ONLY.includes(id)) continue; const t0 = Date.now();
  if (!room && await p.evaluate(() => !!game.room)) { await p.reload(); await ready(); }
  if (room) await p.evaluate(async (id) => { // go in there
    const g = game, sim = (s) => { for (let i = 0; i < s * 10; i++) g.sim(0.1, {}); }; for (let i = 0; i < 3 && g.room; i++) { g.leave(); sim(4); if (g.room) { g.room.exit?.(); sim(6); } }
    if (id === 'deep') { const b = g.fleet.boats[0]; g.fleet.pick = b; g.player.teleport(b.pos.x - 3, 1, b.pos.z, 0); g.sim(0.3, {}); g.current()?.use(); g.sim(0.5, {}); b.pos.set(420, -39, 760); for (let i = 0; i < 20 && !g.deep; i++) g.sim(0.2, { fire: true }); sim(6); return; } const b = id === 'under' ? g.underB : id === 'caves' ? g.caveB : g.aqua.doors[0]; g.player.teleport(b.door[0] + b.nx * 2.5, (b.y ?? 0) + 0.1, b.door[1] + b.nz * 2.5, Math.PI); g.sim(0.4, {}); g.enter(b); sim(6);
  }, id);
  const url = await p.evaluate(async ([id, cut, gain, sea]) => {
    const g = game, T = g.THREE, R = g.renderer, a = g.worldMap.areas.find((q) => q.id === id), H = a.w * 9 / 16, NX = 5, NZ = 3, W = 320, h = 300, S = 2, out = new OffscreenCanvas(1600, 900), x = out.getContext('2d'), cam = new T.OrthographicCamera(-a.w / NX / 2, a.w / NX / 2, H / NZ / 2, -H / NZ / 2, 0, cut + 90);
    cam.up.set(0, 0, -1); for (const k of [0, 1, 2]) cam.layers.enable(k); const rt = new T.WebGLRenderTarget(W * S, h * S, { type: T.FloatType, samples: 4 }), f = new Float32Array(W * S * h * S * 4), scene = a.room ? g.room.scene : g.scene, base = a.room ? 4000 : 0, tile = new OffscreenCanvas(W * S, h * S), tx = tile.getContext('2d'), im = tx.createImageData(W * S, h * S);
    const blue = new T.Mesh(new T.PlaneGeometry(4000, 4000).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: 0x2f9fd8, transparent: true, opacity: 0.72, depthWrite: false, fog: false })); blue.position.set(a.x, -1.2, a.z); blue.renderOrder = 900; if (sea) scene.add(blue);
    for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
      const cx = a.x + ((i + 0.5) / NX - 0.5) * a.w, cz = a.z + ((j + 0.5) / NZ - 0.5) * H; if (!a.room) { g.player.teleport(cx, 60, cz, 0); for (let k = 0; k < 6; k++) { g.player.vel.set(0, 0, 0); g.sim(0.1, {}); } g.draw(); }
      if (id === 'caves') { // its big places are only there while the child is near
        const q = [[-108, -5, -84], [96, -4, -38], [0, -5, -226], [0, -14, -314], [0, 1, -60]].sort((m, n) => Math.hypot(m[0] + 4000 - cx, m[2] + 4000 - cz) - Math.hypot(n[0] + 4000 - cx, n[2] + 4000 - cz))[0];
        g.player.carry = { x: 4000 + q[0], y: q[1], z: 4000 + q[2], facing: 0 }; for (let k = 0; k < 10; k++) g.sim(0.1, {}); const U = g.room.under; U.head.intensity = 0; for (const o of U.pool) o.l.intensity = 0;
      }
      const S0 = g.city.S, hide = [g.deco.group, g.fests.group, g.wheel.group, S0.sky, S0.stars, S0.moon, S0.rain, S0.snow, g.player.mesh, g.pet?.root ?? g.pet?.group, g.weather.puffs, g.year.air?.group, g.guide.beam, ...g.guide.arrows, g.raceHi.arrow, id === 'dragons' ? g.drakes.land.clouds : null].filter((o) => o?.isObject3D && o.visible), lights = [];
      for (const o of hide) o.visible = false; scene.traverse((o) => { if (o.isLight && o.shadow) { lights.push([o, o.shadow.intensity]); o.shadow.intensity = 0; } }); const fog = scene.fog, d0 = fog?.density, bg = scene.background; if (fog) { if ('density' in fog) fog.density = 0; else { fog.near = 1e5; fog.far = 1e6; } }
      cam.position.set(cx, cut, cz); cam.lookAt(cx, cut - 10, cz); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); const was = new T.Color(), wa = R.getClearAlpha(); R.getClearColor(was); scene.background = null; R.setClearColor(a.room ? 0x141a33 : 0x8fd46a, 1); R.setRenderTarget(rt); R.clear(); R.shadowMap.needsUpdate = false; R.render(scene, cam); R.readRenderTargetPixels(rt, 0, 0, W * S, h * S, f); R.setRenderTarget(null); R.setClearColor(was, wa); scene.background = bg;
      for (const o of hide) o.visible = true; for (const [o, k] of lights) o.shadow.intensity = k; if (fog && 'density' in fog) fog.density = d0;
      for (let r = 0; r < h * S; r++) for (let c = 0; c < W * S; c++) { const q = ((h * S - 1 - r) * W * S + c) * 4, o = (r * W * S + c) * 4; let m = 0, gk = gain; if (id === 'caves') { const X = cx + (c / (W * S) - 0.5) * (a.w / NX) - 4000, Z = cz + (r / (h * S) - 0.5) * (H / NZ) - 4000, D = Math.hypot(X, Z + 226), V = Math.hypot(X, Z + 314); if (V < 56 || (Z < -252 && Z > -264 && Math.abs(X) < 14)) gk = 1.05; else if (D < 27.5) gk = 1.3; else if (Z < -203 && Z > -250 && Math.abs(X) > 10 && D > 27.5) { im.data.set([58, 68, 118, 255], o); continue; } } const v = [0, 1, 2].map((e) => { const u = Math.max(0, f[q + e]) * gk; return Math.pow(Math.min(1, u * 1.12 / (1 + u * 0.22)), 1 / 2.2); }); m = (v[0] + v[1] + v[2]) / 3; for (let e = 0; e < 3; e++) im.data[o + e] = 255 * Math.max(0, Math.min(1, m + (v[e] - m) * 1.12 + 0.03)); im.data[o + 3] = 255; }
      tx.putImageData(im, 0, 0); x.imageSmoothingQuality = 'high'; x.drawImage(tile, i * W, j * h, W, h);
    }
    rt.dispose(); scene.remove(blue); const bl = await out.convertToBlob({ type: 'image/webp', quality: 0.8 }); return await new Promise((ok) => { const r = new FileReader(); r.onload = () => ok(r.result); r.readAsDataURL(bl); });
  }, [id, CUT[id] ?? 150, GAIN[id] ?? 1, SEA.includes(id)]);
  const d = Buffer.from(url.split(',')[1], 'base64'); writeFileSync(`${DIR}/${id}.webp`, d); console.log(id, (d.length / 1024).toFixed(0) + ' KB', ((Date.now() - t0) / 1000).toFixed(0) + ' s');
}
process.exit(0);
