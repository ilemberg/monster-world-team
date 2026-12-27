// Takes the picture for the map: the real land seen straight from above, piece by piece, stretched the
// way the map is. Writes c_<i>_<j>_<w>_<h>.bin (RGBA, bottom row first). Use: node bake.mjs <folder>
import { writeFileSync } from 'fs';
const pw = await import(process.env.PLAYWRIGHT ?? 'playwright'), chromium = (pw.default ?? pw).chromium;
const D = process.argv[2], F = 2, XS = [[-2080, 0], [-1400, 180], [-262, 545], [262, 1135], [520, 1335], [1920, 1900]], ZS = [[-1000, 0], [-262, 168], [262, 596], [560, 714], [1644, 1069]];
const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 640, height: 360 } });
await p.addInitScript(() => { window.__noLoop = true; localStorage['mw.who'] = 'Logan'; localStorage['mw.profile.Logan'] = JSON.stringify({ name: 'Logan', coins: 0, pet: { name: 'Caleb', stage: 'baby', xp: 0 }, turn: 0, items: {}, levels: {}, wear: {} }); });
await p.goto('http://localhost:4173/?q=fast'); await p.waitForFunction(() => window.game?.player, null, { timeout: 300000 });
await p.evaluate(() => {
  const g = game, S = g.city.S, T = g.THREE; g.sharedSky.update = () => {}; g.weather.set({ want: 0, snowy: false, storm: false }); g.year.turn(true, 6); g.year.ease(1e3); g.sim(0.5, { pause: false }); g.city.skipTime(((0.3 - g.city.timeOfDay + 1) % 1) * 1200); g.player.teleport(-60, 3, 1205, 0); g.sim(0.6, {}); g.player.teleport(0, 300, 0, 0); g.sim(0.1, {});
  const cam = window.CAM = new T.OrthographicCamera(-1, 1, 1, -1, 1, 1200); cam.up.set(0, 0, -1); cam.layers.enableAll();
  for (const o of [g.deco.group, g.fests.group, g.wheel.group, S.sky, S.stars, S.moon, S.rain, S.snow, g.player.mesh, ...g.city.waters, g.weather.puffs]) if (o) o.visible = false;
  for (const v of Object.values(S.life ?? {})) for (const q of Array.isArray(v) ? v : [v]) { const o = q?.isObject3D ? q : q?.g?.isObject3D ? q.g : null; if (o) o.visible = false; }
  g.ski.piste.group.traverse((c) => { c.visible = true; });
  for (const v of Object.values(g.wild)) for (const q of Array.isArray(v) ? v : [v]) { const m = q?.isObject3D ? q : q?.g?.isObject3D ? q.g : q?.im?.isObject3D ? q.im : null; m?.traverse((c) => { c.visible = true; }); }
});
for (let i = 0; i < XS.length - 1; i++) for (let j = 0; j < ZS.length - 1; j++) {
  // the Fun Park is only drawn when the child is there
  if (i === 0) await p.evaluate(() => { const g = game; g.player.teleport(-1760, 12, -290, 0); g.sim(0.6, {}); g.park.mob.visible = true; });
  const r = await p.evaluate(([[x0, p0], [x1, p1], [z0, q0], [z1, q1], F]) => {
    const g = game, T = g.THREE, R = g.renderer, w = (p1 - p0) * F, h = (q1 - q0) * F, c = CAM; for (const q of [...g.roboMore.parts.map((a) => a.g), ...g.dinoMore.parts.map((a) => a.g), g.seaside.group, g.dino.group, g.giantI.group, g.aqua.group, g.zoo.group, g.horses.group, ...g.horses.ranch.parts, g.desert.group, g.base.group, g.island.group, g.fleet.group, g.drakes.land.group, g.drakes.land.clouds, g.park.group, g.park.tall, g.park.mob, g.airport.group, g.ski.group, ...g.scene.children.filter((o) => ['homes', 'ball park', 'tabletop', 'the big grab', 'searide'].includes(o.name) || o.name.startsWith('duo ')), ...g.airport.planes.map((a) => a.g), ...g.helis.list.map((a) => a.g)]) if (q) for (let o = q; o; o = o.parent) o.visible = true; for (const v of Object.values(g.wild)) for (const q of Array.isArray(v) ? v : [v]) { const m = q?.isObject3D ? q : q?.g?.isObject3D ? q.g : q?.im?.isObject3D ? q.im : null; m?.traverse((c) => { c.visible = true; }); } for (const q of g.ocean.bigs) q.g.visible = true; g.park.high.near.visible = false; for (const o of g.seaRide.place.pieces) o.m.visible = o.box.min.z < 480; g.scene.updateMatrixWorld(true);
    c.left = -(x1 - x0) / 2; c.right = (x1 - x0) / 2; c.top = (z1 - z0) / 2; c.bottom = -(z1 - z0) / 2; c.updateProjectionMatrix(); c.position.set((x0 + x1) / 2, 600, (z0 + z1) / 2); c.lookAt((x0 + x1) / 2, 0, (z0 + z1) / 2); c.updateMatrixWorld();
    const rt = new T.WebGLRenderTarget(w, h, { type: T.FloatType, samples: 4 }), was = new T.Color(); R.getClearColor(was); R.setClearColor(0x000000, 0); g.scene.fog.density = 0; R.setRenderTarget(rt); R.clear(); R.shadowMap.needsUpdate = false; R.render(g.scene, c);
    const f = new Float32Array(w * h * 4), o = new Uint8Array(w * h * 4); R.readRenderTargetPixels(rt, 0, 0, w, h, f); R.setRenderTarget(null); rt.dispose(); R.setClearColor(was, 1);
    for (let k = 0; k < w * h; k++) { for (let e = 0; e < 3; e++) { const v = Math.max(0, f[k * 4 + e]); o[k * 4 + e] = 255 * Math.pow(Math.min(1, v / (1 + v * 0.18)), 1 / 2.2); } o[k * 4 + 3] = Math.min(255, f[k * 4 + 3] * 255); }
    let s = ''; for (let k = 0; k < o.length; k += 32768) s += String.fromCharCode.apply(null, o.subarray(k, k + 32768)); return { w, h, d: btoa(s) };
  }, [XS[i], XS[i + 1], ZS[j], ZS[j + 1], F]);
  writeFileSync(`${D}/c_${i}_${j}_${r.w}_${r.h}.bin`, Buffer.from(r.d, 'base64'));
}
await b.close();
