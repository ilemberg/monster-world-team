// The stone giant: a huge face in the north wall who has slept for a thousand years. Five crystals
// in front of it light up one after the other; whoever repeats their song three times wakes it up.
// It yawns, says good morning and opens its mouth, with a treasure on its tongue.
import * as THREE from 'three';
import { Kit } from '../kit';
import { say } from '../../audio/voice';
import { cell, floorAt } from './shape';
import { O, TAU, V, dice, ease, glowMat, rockMat, turnTo, type Under } from './base';
import type { Goal } from './lamps';

const COLS: [string, number][] = [['red', 0xff4a5e], ['yellow', 0xffd040], ['green', 0x5ae07a], ['blue', 0x4a9aff], ['purple', 0xb46aff]], VOICE = { pitch: 0.2, rate: 0.72, who: 'giant' };
export function giant(U: Under, goals: Goal[]) {
  const C = cell('giant'), R = dice(17), T = U.T, F = V(C.x, C.y + 7.2, -152.6), stone = rockMat(true), g = new THREE.Group(), lit = U.zone('giant').lit; g.position.copy(F); U.root.add(g);
  const STONE = 0xc4d6c6, DARK = 0x86a092, MOSS = 0x6cbb5c;
  // ================= the face =================
  const mk = (k: Kit, parent: THREE.Object3D, m: THREE.Material = stone) => { const o = new THREE.Mesh(k.geo(), m); o.castShadow = o.receiveShadow = true; parent.add(o); return o; };
  const face = new Kit().add(new THREE.SphereGeometry(8, 34, 24), STONE, 0, 1.4, -4.2, { sy: 0.98, sz: 0.72 }); // the head, half in the wall
  face.add(new THREE.SphereGeometry(1.5, 18, 14), STONE, 0, 0.5, 2.3, { sx: 1, sy: 1.25, sz: 1.1 }).add(new THREE.SphereGeometry(0.75, 14, 10), STONE, -1.05, -0.3, 2, {}).add(new THREE.SphereGeometry(0.75, 14, 10), STONE, 1.05, -0.3, 2, {}); // nose
  for (const s of [-1, 1]) { face.add(new THREE.SphereGeometry(1.7, 18, 12), STONE, s * 2.9, 4.6, 0.7, { sx: 1.35, sy: 0.42, sz: 0.8, rz: s * -0.12 }).add(new THREE.SphereGeometry(1.75, 18, 12), STONE, s * 4.1, -0.7, 0.2, { sy: 0.85, sz: 0.7 }).add(new THREE.SphereGeometry(1.85, 18, 12), DARK, s * 2.9, 2.5, -0.35, { sz: 0.5 }).add(new THREE.SphereGeometry(1.9, 14, 10), STONE, s * 7.9, 1.6, -4, { sx: 0.45, sy: 1.25 }).add(new THREE.SphereGeometry(1.1, 12, 8), DARK, s * 8.3, 1.6, -3.3, { sx: 0.4, sy: 1.1 }); }
  face.add(new THREE.TorusGeometry(2.7, 0.5, 10, 28, Math.PI), DARK, 0, -2.5, 1.35, { sy: 0.36, rz: Math.PI, rx: 0.12 }); for (const s of [-1, 1]) face.ball(0.62, STONE, s * 2.85, -2.35, 1.2); // a mouth that smiles in its sleep
  for (let i = 0; i < 26; i++) { const a = Math.PI * (0.06 + 0.88 * (i / 25)), r = 7.9 + (i % 3) * 0.5; face.add(new THREE.IcosahedronGeometry(1 + R() * 0.9, 1), i % 4 ? MOSS : 0x8ad474, Math.cos(a) * r, 1.6 + Math.sin(a) * r * 0.98, -2.6 + R() * 1.6); } // hair of moss
  mk(face, g); const deco = new Kit(); for (let i = 0; i < 9; i++) { const a = Math.PI * (0.12 + 0.76 * (i / 8)), x = Math.cos(a) * 8, y = 2.2 + Math.sin(a) * 8, z = -0.9 + R(); deco.cyl(0.1, 0.14, 0.9, 0xcfc4d8, x, y, z, { rz: -Math.cos(a) * 0.7 }, 7).add(new THREE.SphereGeometry(0.42 + R() * 0.25, 12, 6, 0, TAU, 0, Math.PI / 2), [0xff7ad8, 0x7affd8, 0xffc060][i % 3], x + Math.cos(a) * 0.35, y + 0.42, z, { sy: 0.7, rz: -Math.cos(a) * 0.7 }); } mk(deco, g, glowMat(0.5, 0.3));
  // eyes that follow the child, under stone lids
  const eyeM = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.2, emissive: 0xffffff, emissiveIntensity: 0.12 }), eyes = [-1, 1].map((s) => { const o = new THREE.Group(); o.position.set(s * 2.9, 2.6, 0.35); g.add(o); const ball = mk(new Kit().ball(1.6, 0xf4efdf, 0, 0, 0).ball(1.0, 0xffa62e, 0, 0, 0.78, { sz: 0.9 }).ball(0.58, 0x14100c, 0, 0, 1.4, { sz: 0.75 }).ball(0.2, 0xffffff, -0.24, 0.26, 1.76), o, eyeM), lid = new THREE.Group(); o.add(lid); mk(new Kit().add(new THREE.SphereGeometry(1.8, 24, 12, 0, TAU, 0, Math.PI / 2), STONE, 0, 0, 0).add(new THREE.TorusGeometry(1.76, 0.12, 8, 30), DARK, 0, 0.02, 0, { rx: Math.PI / 2 }), lid, stone); return { ball, lid }; });
  // the jaw, the dark mouth, and the tongue that comes down to the ground
  g.add(new THREE.Mesh(new THREE.SphereGeometry(2.75, 22, 12), new THREE.MeshBasicMaterial({ color: 0x160a18 }))); g.children[g.children.length - 1].position.set(0, -4.4, -1.6); g.children[g.children.length - 1].scale.set(1, 0.8, 0.8);
  const jaw = new THREE.Group(); jaw.position.set(0, -3.2, -2.4); g.add(jaw); const jk = new Kit().add(new THREE.SphereGeometry(3.7, 26, 14, 0, TAU, Math.PI * 0.44, Math.PI * 0.56), STONE, 0, -0.4, 1.4, { sy: 0.8, sz: 0.86 }).add(new THREE.TorusGeometry(2.9, 0.5, 10, 26), STONE, 0, -0.75, 1.5, { rx: Math.PI / 2, sy: 0.86 }); for (let i = 0; i < 6; i++) jk.box(0.62, 0.62, 0.42, 0xe4dcc4, -1.75 + i * 0.7, -0.35, 3.4 - Math.abs(i - 2.5) ** 2 * 0.13, { rz: (R() - 0.5) * 0.2 }); for (let i = 0; i < 12; i++) jk.add(new THREE.IcosahedronGeometry(0.8 + R() * 0.5, 1), MOSS, (i - 5.5) * 0.55, -3 - (1 - Math.abs(i - 5.5) / 6) * 0.9, 2.5 - Math.abs(i - 5.5) * 0.22); mk(jk, jaw);
  const tongue = mk(new Kit().ball(1.6, 0xd8607a, 0, -0.55, 1.9, { sy: 0.28, sz: 1.2 }), jaw, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4 })); void tongue;
  const chest = new THREE.Group(); { const k = new Kit().box(1.5, 0.7, 0.95, 0x8a4a2a, 0, 0.35, 0).cyl(0.48, 0.48, 1.5, 0x9a5a34, 0, 0.7, 0, { rz: Math.PI / 2 }).box(0.16, 1.2, 1.02, 0xffc83a, -0.5, 0.55, 0).box(0.16, 1.2, 1.02, 0xffc83a, 0.5, 0.55, 0).box(0.3, 0.34, 0.1, 0xffe07a, 0, 0.62, 0.52); for (let i = 0; i < 26; i++) k.cyl(0.13, 0.13, 0.05, 0xffd040, (R() - 0.5) * 2.4, 0.03 + R() * 0.12, 0.6 + (R() - 0.5) * 1, { rx: (R() - 0.5) * 0.8, rz: (R() - 0.5) * 0.8 }, 10); mk(k, chest, glowMat(0.18, 0.2)); chest.position.set(0, -0.2, 2); chest.visible = false; jaw.add(chest); }
  // two hands of stone resting on the ground
  const hands = new Kit(); for (const s of [-1, 1]) { const x = s * 9.4, z = 9.2; hands.add(new THREE.SphereGeometry(1.9, 18, 12), STONE, x, -7.1 + (floorAt(C.x + x, F.z + z) - C.y), z, { sy: 0.55, sz: 1.1 }); for (let i = 0; i < 4; i++) hands.add(new THREE.CapsuleGeometry(0.5, 1.3, 5, 12), STONE, x + (i - 1.5) * 0.98, -7.05 + (floorAt(C.x + x, F.z + z) - C.y), z + 2.2 - Math.abs(i - 1.4) * 0.25, { rx: Math.PI / 2 - 0.12 }); U.solid(C.x + x, C.y + 0.4, F.z + z + 0.8, 1.9, 0.8, 2.6); } mk(hands, g);
  U.solid(C.x, C.y + 6, F.z - 1.4, 7, 7, 2.6); U.solid(C.x, C.y + 1.4, F.z + 0.4, 3.6, 1.6, 1.5); U.lamp(C.x - 5.5, C.y + 6, F.z + 8.5, 0x9dffc0, 1.7); U.lamp(C.x + 5.5, C.y + 9, F.z + 7.5, 0xffe2b0, 1.5);

  // ================= five singing crystals =================
  const stones0 = V(C.x, C.y + 2, F.z + 11), stones = COLS.map(([name, col], i) => { const a = (i - 2) * 0.42, x = C.x + Math.sin(a) * 10, z = F.z + 3.6 + Math.cos(a) * 7.6, y = floorAt(x, z), o = new THREE.Group(); o.position.set(x, y, z); U.root.add(o); const m = new THREE.MeshPhysicalMaterial({ color: col, roughness: 0.12, clearcoat: 1, emissive: col, emissiveIntensity: 0.12 }), k = new Kit(); k.cyl(0.42, 0.3, 1.7, 0xffffff, 0, 0.8, 0, {}, 6).cone(0.42, 0.65, 0xffffff, 0, 1.97, 0, {}, 6).cyl(0.2, 0.17, 0.8, 0xe8e8ff, 0.42, 0.35, 0.1, { rz: -0.35 }, 6).cone(0.2, 0.3, 0xe8e8ff, 0.61, 0.86, 0.1, { rz: -0.35 }, 6); const q = new THREE.Mesh(k.geo(), m); q.castShadow = true; o.add(q); U.zone('giant').k.cyl(0.95, 1.1, 0.24, 0x6a7a72, x, y + 0.08, z, {}, 9); U.round(x, y + 1.1, z, 0.5, 1.1); void lit; return { name, col, q, m, x, y, z, on: 0, hop: 0 }; }), ring = U.lamp(stones0.x, stones0.y, stones0.z, 0xffffff, 0.1);
  const blink = (i: number, k = 1) => { const s = stones[i]; s.on = 1 * k; s.hop = 1; ring.p.set(s.x, s.y + 1.8, s.z + 0.8); ring.c.set(s.col); ring.k = 1.7; U.burst(V(s.x, s.y + 1.6, s.z), 14, [s.col, 0xffffff], 2.6, 0.09, -0.5); T.ui.toast(`${['🔴', '🟡', '🟢', '🔵', '🟣'][i]} ${s.name}`, 0.75); sayName(s.name); }; const sayName = (n: string) => say(n, { pitch: 1.3, rate: 1.1 });
  type Mode = 'sleep' | 'show' | 'play' | 'wake' | 'awake'; let mode: Mode = U.has('giant') ? 'awake' : 'sleep', song: number[] = [], round = 0, at = 0, mt = 0, next = 0, talked = 0, chestT = 0, given = U.has('giant'); const base = U.easy ? 2 : 3;
  const show = () => { mode = 'show'; mt = 0; next = 0; at = 0; const p = T.player.position.clone(), eye = V(O.x + C.x, O.y + C.y + 5.4, O.z + F.z + 25); U.film = () => ({ eye, at: V(O.x + C.x, O.y + C.y + 3.6 + round * 0.5, O.z + F.z + 5), fov: 58 }); U.skipFilm = () => {}; void p; };
  const start = () => { round = 0; song = Array.from({ length: base + 2 }, (_, i) => { void i; return (Math.random() * 5) | 0; }).map((v, i, a) => (i && v === a[i - 1] ? (v + 1 + ((Math.random() * 3) | 0)) % 5 : v)); for (let i = 1; i < song.length; i++) if (song[i] === song[i - 1]) song[i] = (song[i] + 1) % 5; U.tell('🎵', 'Look and listen! The crystals sing a song of colours.'); show(); mt = -2.2; };
  const wake = () => {
    mode = 'wake'; mt = 0; U.film = () => { const k = ease(Math.min(1, mt / 7)); return { eye: V(O.x + C.x + 6 - k * 5, O.y + C.y + 3 + k * 2.4, O.z + F.z + 24 - k * 7), at: V(O.x + C.x, O.y + C.y + 6.4 - k * 1.6, O.z + F.z), fov: 60, shake: mt < 3.4 ? 0.14 : 0 }; }; U.skipFilm = () => { mt = Math.max(mt, 8.4); };
    U.tell('🌋', 'Rumble... rumble...', VOICE, 2.4);
  };
  const touch = (i: number) => {
    if (mode !== 'play') return; blink(i); if (song[at] !== i) { mode = 'show'; mt = -2.4; at = 0; next = 0; const n = stones[song[0]].name; setTimeout(() => { U.tell('🎵', `Oops! The song starts with ${n}. Watch again!`); show(); mt = -2; }, 900); return; }
    at++; if (at < base + round) return; round++; mode = 'show'; mt = -99; U.burst(V(C.x, C.y + 8, F.z + 4), 60, COLS.map((c) => c[1]), 6, 0.14, -2);
    if (round < 3) { const r = round; setTimeout(() => { U.tell('🎵', r === 1 ? 'Yes! Look, the giant smiles in its sleep. Now one more colour!' : 'It opens one eye! One last song!'); show(); mt = -2.6; }, 900); } else setTimeout(wake, 900);
  };
  U.use(V(C.x, C.y + 2.6, F.z + 13.2), 5, () => (mode === 'sleep' ? 'Wake up the giant' : ''), start);
  stones.forEach((s, i) => U.use(V(s.x, s.y + 2.7, s.z), 1.9, () => (mode === 'play' ? `Touch the ${s.name} crystal` : ''), () => touch(i)));
  // the treasure on the tongue, and a chat with the giant
  const JOKES = ['Good morning! Is it Tuesday already?', 'I dreamed that a tiny mole danced on my nose.', 'You have a good memory. I forgot where my feet are.', 'If you hear thunder, that is only my tummy.', 'Come back soon! I will try to stay awake.', 'My hair needs water. Do you know a cloud?'];
  U.use(V(C.x, C.y + 2.6, F.z + 4.6), 3.6, () => (mode !== 'awake' ? '' : !given ? 'Take the treasure' : 'Talk to the giant'), () => { if (!given) { given = true; if (U.find('giant')) T.pay(25); chestT = 1; T.sp.rain(T.player.position, 90, 5); U.tell('💰', 'Twenty-five coins from the giant! It says: thank you for waking me with a song.', undefined, 6); return; } U.tell('🗿', JOKES[talked++ % JOKES.length], VOICE); });

  // ================= every frame =================
  let open = given ? 1 : 0, mouth = 0, look = 0, tilt = 0; const jawAt = (v: number) => { jaw.rotation.x = v * 0.3; jaw.position.y = -3.2 - v * 0.9; };
  U.steps.push((dt, t, me) => {
    const d = Math.hypot(me.x - C.x, me.z - (F.z + 8)); mt += dt;
    ring.k = Math.max(0.1, ring.k - dt * 2.2); for (const s of stones) { s.on = Math.max(0, s.on - dt * 1.5); s.hop = Math.max(0, s.hop - dt * 2.4); const idle = mode === 'play' ? 0.3 + Math.sin(t * 4 + s.x) * 0.12 : 0.12 + Math.sin(t * 1.2 + s.x) * 0.05; s.m.emissiveIntensity = idle + s.on * 1.7; s.q.scale.set(1 + s.hop * 0.12, 1 + Math.sin(s.hop * Math.PI) * 0.22, 1 + s.hop * 0.12); }
    // the song plays, then it is the child's turn
    if (mode === 'show' && mt > next * 0.85 && mt > 0) { if (next < base + round) blink(song[next++]); else if (mt > next * 0.85 + 0.35) { mode = 'play'; at = 0; U.film = null; T.ui.toast('🎵 Your turn! Touch the crystals.', 2.6); } }
    if (mode === 'wake') { if (mt > 1.2 && mt - dt <= 1.2) for (let i = 0; i < 5; i++) U.burst(V(C.x + (i - 2) * 3.4, C.y + 13, F.z + 1), 16, [0x8a9e90, 0x67a65a, 0xc8d2c0], 2, 0.16, -8); if (mt > 3.6 && mt - dt <= 3.6) U.tell('🗿', 'Yaaawn! Good morning, little one!', VOICE, 3.4); if (mt > 6.4) chest.visible = true; if (mt > 8.6) { mode = 'awake'; U.film = null; } }
    const lidTo = mode === 'awake' ? 1 : mode === 'wake' ? ease(THREE.MathUtils.clamp((mt - 1.4) / 2, 0, 1)) : round === 2 ? 0 : 0, wink = Math.sin(t * 0.8) > 0.985 ? 1 : 0; open += (lidTo - open) * Math.min(1, dt * 4);
    const mTo = mode === 'wake' ? (mt > 3.2 ? 1 : 0) : mode === 'awake' ? (given ? 0.12 + Math.max(0, Math.sin(t * 5)) * (speech > 0 ? 0.45 : 0) : 1) : 0.06 + Math.max(0, Math.sin(t * 0.9)) * 0.14; mouth += (mTo - mouth) * Math.min(1, dt * 3); jawAt(mouth); speech = Math.max(0, speech - dt); if (chestT > 0) { chestT -= dt; if (chestT <= 0) chest.visible = false; } chest.visible ||= mode === 'awake' && !given;
    look = turnTo(look, d < 34 ? THREE.MathUtils.clamp(Math.atan2(me.x - C.x, me.z - F.z), -0.8, 0.8) : 0, dt * 3); tilt += ((d < 34 ? THREE.MathUtils.clamp((F.y - me.y) * 0.035, 0, 0.4) : 0.1) - tilt) * Math.min(1, dt * 3);
    eyes.forEach((e, i) => { const one = mode !== 'awake' && mode !== 'wake' && round === 2 && i === 0 ? 0.75 : open; e.ball.rotation.set(tilt, look, 0); e.lid.rotation.x = 1.5 - Math.max(0, one - wink * 0.95) * 2.35 + (one < 0.05 ? Math.sin(t * 0.9) * 0.05 : 0); }); eyeM.emissiveIntensity = 0.12 + open * 0.06;
    // it snores little clouds of dust
    if (mode === 'sleep' && d < 40 && Math.sin(t * 0.9) > 0.98 && Math.random() < dt * 20) U.burst(V(C.x + (Math.random() < 0.5 ? -0.6 : 0.6), F.y - 0.6, F.z + 3.6), 3, [0xc8d2c0, 0xffffff], 1.2, 0.14, 0.6);
  });
  let speech = 0; const tell = U.tell.bind(U); U.tell = (f, x, v, n) => { if (v === VOICE) speech = Math.min(4, 1 + x.length / 16); tell(f, x, v, n); };
  goals.push({ icon: '🗿', text: 'Wake up the stone giant', hint: 'A stone giant sleeps in the biggest hall. The crystals know a song that wakes it up!', at: () => (mode === 'awake' && given ? null : V(C.x, C.y, F.z + 13)) });
  return { stones, touch, get mode() { return mode; }, get song() { return song.slice(0, base + round); }, get given() { return given; } };
}
