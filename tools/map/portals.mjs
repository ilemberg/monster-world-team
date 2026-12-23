// Takes the square pictures behind the magic rings (src/world/missions/portal.ts), 512 x 512, in clear
// summer morning light. Use, with the built game on port 4173:
//   node tools/map/portals.mjs public/portals <name>=<eye x,y,z>,<looks at x,y,z>[,<field of view>] ...
// CDP=http://localhost:9333 uses a browser that has the game open already.
import { mkdirSync, writeFileSync } from 'fs';
const pw = await import(process.env.PLAYWRIGHT ?? 'playwright'), chromium = (pw.default ?? pw).chromium;
const [dir, ...l] = process.argv.slice(2); mkdirSync(dir, { recursive: true });
let p, b; if (process.env.CDP) { b = await chromium.connectOverCDP(process.env.CDP); p = b.contexts()[0].pages().find((q) => q.url().includes('4173')); } else {
  b = await chromium.launch(); p = await b.newPage({ viewport: { width: 960, height: 540 } });
  await p.addInitScript(() => { window.__noLoop = true; localStorage['mw.who'] = 'Logan'; localStorage['mw.profile.Logan'] = JSON.stringify({ name: 'Logan', coins: 0, pet: { name: 'Caleb', stage: 'baby', xp: 0 }, turn: 0, items: {}, levels: {}, wear: {} }); });
  await p.goto('http://localhost:4173/');
}
await p.waitForFunction(() => window.game?.player, null, { timeout: 300000 }); const E = (f, a) => p.evaluate(f, a);
await E(() => { const g = game; g.saga.stage.end(); g.year.turn(true, 6); g.year.ease(1e3); g.sim(0.5, {}); g.weather.want = 0; g.weather.rain = 0; g.weather.timer = 1e5; for (let i = 0; i < 160 && g.weather.snow + g.weather.wet > 0.02; i++) g.weather.update(1, 0, g.player.position, false, 0, 0); g.city.skipTime(((0.36 - g.city.timeOfDay + 1) % 1) * 1200); });
for (const s of l) { const [id, v] = s.split('='), n = v.split(',').map(Number);
  const url = await E(async ([ex, ey, ez, ax, ay, az, fov]) => { const g = game, V = (x, y, z) => new g.THREE.Vector3(x, y, z); g.player.teleport(ex, ey - 1.5, ez, 0); g.player.mesh.visible = false; const h = g.seaside.S.hold; g.seaside.S.hold = { step: () => { g.player.carry = { x: ex, y: ey - 1.5, z: ez, facing: Math.atan2(ax - ex, az - ez) }; return true; }, off() {}, verb: '', shot: () => ({ eye: V(ex, ey, ez), at: V(ax, ay, az), fov: fov || 60 }) }; for (let i = 0; i < 90; i++) g.sim(1 / 30, {});
    const hide = [g.player.mesh, g.guide.beam, ...g.guide.arrows, g.parade.group, g.pet?.root ?? g.pet?.group, g.ninjas?.group].filter((q) => q?.isObject3D && q.visible); for (const q of hide) q.visible = false; g.draw(); for (const q of hide) q.visible = false; g.draw(); const c = g.renderer.domElement, S = Math.min(c.width, c.height), out = new OffscreenCanvas(512, 512); out.getContext('2d').drawImage(c, (c.width - S) / 2, (c.height - S) / 2, S, S, 0, 0, 512, 512); for (const q of hide) q.visible = true; g.player.carry = null; g.seaside.S.hold = h; const b = await out.convertToBlob({ type: 'image/webp', quality: 0.82 }); return await new Promise((ok) => { const r = new FileReader(); r.onload = () => ok(r.result); r.readAsDataURL(b); }); }, n);
  const d = Buffer.from(url.split(',')[1], 'base64'); writeFileSync(`${dir}/${id}.webp`, d); console.log(id, (d.length / 1024).toFixed(0) + 'K'); }
process.exit(0);
