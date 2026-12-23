// Takes the pictures for the street windows (src/world/windows.ts): goes into one building of every kind, looks
// in from just behind the front, and puts all pictures into one. Use, with the built game on port 4173:
//   node tools/map/windows.mjs        (writes public/windows.webp and src/world/windowTiles.ts; build again after it)
// CDP=http://localhost:9333 uses a browser that has the game open already.
import { writeFileSync } from 'fs';
const pw = await import(process.env.PLAYWRIGHT ?? 'playwright'), chromium = (pw.default ?? pw).chromium;
let p; if (process.env.CDP) { const b = await chromium.connectOverCDP(process.env.CDP); p = b.contexts()[0].pages().find((q) => q.url().includes('4173')); } else {
  const b = await chromium.launch(); p = await b.newPage({ viewport: { width: 640, height: 360 } });
  await p.addInitScript(() => { window.__noLoop = true; localStorage['mw.who'] = 'Logan'; localStorage['mw.profile.Logan'] = JSON.stringify({ name: 'Logan', coins: 0, pet: { name: 'Caleb', stage: 'baby', xp: 0 }, turn: 0, items: {}, levels: {}, wear: {} }); });
  await p.goto('http://localhost:4173/?q=fast');
}
await p.waitForFunction(() => window.game?.windows, null, { timeout: 300000 });
const keys = await p.evaluate(() => { const g = game; g.year.turn(true, 5); g.year.ease(1e3); g.sim(0.5, {}); const k = [...g.windows.shots.keys()].sort(); window.__sheet = new OffscreenCanvas(4 * 512, Math.ceil(k.length / 4) * 192); return k; });
for (let n = 0; n < keys.length; n++) {
  const how = await p.evaluate(async ([key, n]) => {
    const g = game, T = g.THREE, R = g.renderer, wait = async (ok) => { for (let i = 0; i < 90 && !ok(); i++) { g.sim(0.25, {}); await new Promise((r) => setTimeout(r, 4)); } }, free = () => !g.player.script && !g.busy;
    if (g.room) { g.room.onExit(); await wait(() => !g.room && free()); }
    g.city.skipTime(((0.42 - g.city.timeOfDay + 1) % 1) * 1200); const b = g.buildings[g.windows.shots.get(key)]; g.player.carry = null; g.player.teleport(b.door[0] + b.nx * 1.4, 0.2, b.door[1] + b.nz * 1.4, Math.atan2(-b.nx, -b.nz)); g.sim(0.3, {}); g.current()?.use(); await wait(() => g.room && free()); if (!g.room) return 'could not go in';
    for (let i = 0; i < 40; i++) g.sim(0.05, {});
    const H = g.room.hall, scene = g.room.scene, W = 512, h = 192, S = 2, D = H?.o?.D ?? H?.D ?? 0, hide = [g.player.mesh, g.pet?.m?.g, g.pet2?.m?.g].filter((o) => o?.isObject3D && o.visible); for (const o of hide) o.visible = false;
    const cam = new T.PerspectiveCamera(33, W / h, 0.1, 200); if (D) { cam.position.set(4000, 4.6, 4000 + D / 2 + 1.5); cam.lookAt(4000, 3.7, 4000); } else { cam.position.set(4000, 1.75, 4005.9); cam.lookAt(4000, 1.4, 3994.5); } /* the lobby is a small room */ for (const k of [0, 1, 2]) cam.layers.enable(k); cam.updateMatrixWorld(); g.draw();
    const rt = new T.WebGLRenderTarget(W * S, h * S, { type: T.FloatType, samples: 4 }), f = new Float32Array(W * S * h * S * 4); R.setRenderTarget(rt); R.clear(); R.render(scene, cam); R.readRenderTargetPixels(rt, 0, 0, W * S, h * S, f); R.setRenderTarget(null); rt.dispose(); for (const o of hide) o.visible = true;
    const tile = new OffscreenCanvas(W * S, h * S), x = tile.getContext('2d'), im = x.createImageData(W * S, h * S); for (let r = 0; r < h * S; r++) for (let c = 0; c < W * S; c++) { const q = ((h * S - 1 - r) * W * S + c) * 4, o = (r * W * S + c) * 4; for (let e = 0; e < 3; e++) { const v = Math.max(0, f[q + e]) * 1.25, u = v < 0.7 ? v : 0.7 + 0.3 * (1 - Math.exp(-(v - 0.7) / 0.3)); im.data[o + e] = 255 * (u <= 0.0031308 ? u * 12.92 : 1.055 * Math.pow(u, 1 / 2.4) - 0.055); } im.data[o + 3] = 255; }
    x.putImageData(im, 0, 0); const s = window.__sheet.getContext('2d'); s.imageSmoothingQuality = 'high'; s.drawImage(tile, (n % 4) * W, Math.floor(n / 4) * h, W, h); return g.room.name + ' D ' + D;
  }, [keys[n], n]);
  console.log(n, keys[n], how);
}
const url = await p.evaluate(async () => { const bl = await window.__sheet.convertToBlob({ type: 'image/webp', quality: 0.78 }); return await new Promise((ok) => { const r = new FileReader(); r.onload = () => ok(r.result); r.readAsDataURL(bl); }); });
const d = Buffer.from(url.split(',')[1], 'base64'); writeFileSync('public/windows.webp', d);
writeFileSync('src/world/windowTiles.ts', `// Made by tools/map/windows.mjs: which picture of public/windows.webp shows which room.\nexport const TILES: Record<string, number> = {\n${keys.map((k, i) => `  ${JSON.stringify(k).replace(/"/g, "'")}: ${i},`).join('\n')}\n};\n`);
console.log(keys.length, 'pictures', (d.length / 1024).toFixed(0) + ' KB'); process.exit(0);
