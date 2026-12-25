// The three wild coasters over Scream Bay. MANTA DIVE: lying on your belly under a manta ray, down
// into the sea and through a loop shaped like a heart. VOLCANO BLAST: hanging with your feet in the
// air, blown out of a volcano, round a loop made of loops and through a giant skull. BAT FLIP: on
// the wings of a bat, in seats that turn over by themselves, off a piece of track that tips.
import * as THREE from 'three';
import { bigText } from '../../fx/rocket';
import { say, monsterVoice } from '../../audio/voice';
import { sfx } from '../../audio/sfx';
import { TrackRide, station, type Sit } from './coasters';
import { SPECS } from './wildSpecs';
import { WING, batCars, lavaCars, mantaCars } from './wildCars';
import { Stars } from './stars';
import { PAVE, type ParkTools } from './ride';
import type { Wild } from './screamBay';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), PI = Math.PI, mix = THREE.MathUtils.lerp;
/** arms and legs: [shoulder forward, shoulder out, elbow], hands on the bar and hands in the air */
const arms = (kid: any, up: number, a: [number, number, number], b: [number, number, number]) => { for (let i = 0; i < 2; i++) { const s = i ? 1 : -1; kid.arms[i].rotation.set(mix(a[0], b[0], up), 0, s * mix(a[1], b[1], up)); kid.elbows[i].rotation.set(mix(a[2], b[2], up), 0, 0); } };
const legs = (kid: any, f: (i: number) => [number, number]) => { for (let i = 0; i < 2; i++) { const [h, k] = f(i); kid.legs[i].rotation.set(h, 0, (i ? 1 : -1) * 0.07); kid.knees[i].rotation.x = k; } };

export function buildWild(parent: THREE.Object3D, k: ParkTools, glow: (m: THREE.MeshStandardMaterial, v: number) => void): Wild {
  const sign = (l: THREE.MeshStandardMaterial[]) => l.forEach((m) => glow(m, 1.3)), z = -58;
  // ---------- MANTA DIVE ----------
  const lie: Sit = { xs: [-0.95, 0.95], feet: 0.5, turn: () => PI / 2 - 0.12, y: -2.7, x: -2.3, tip: 0.1, look: 0.24, far: 9, alone: true, pose: (kid, t, up) => { arms(kid, up, [-0.5, 1.35, -0.1], [-2.95, 0.12, 0]); legs(kid, (i) => [0.12 + Math.sin(t * 5 + i * 2.5) * 0.1, 0.2 + Math.sin(t * 4 + i) * 0.1]); } };
  const manta = new TrackRide(parent, 'MANTA DIVE', 'Ride MANTA DIVE', V(-1642, PAVE, z - 4.6), V(-1642, PAVE, z - 7), { ...SPECS.manta(), cars: mantaCars(4) }, [0], 2, lie);
  // ---------- VOLCANO BLAST ----------
  const hang: Sit = { xs: [-0.55, 0.55], feet: 0.5, turn: () => 0, y: -2.7, x: -2.9, tip: 0.06, look: 0.26, far: 8, pose: (kid, t, up) => { arms(kid, up, [-1.15, 0.12, -0.7], [-2.9, 0.35, -0.1]); legs(kid, (i) => [-1.2 + Math.sin(t * 3.1 + i * 1.7) * 0.1, 0.75 + Math.sin(t * 3.7 + i * 2) * 0.28]); } };
  const volcano = new TrackRide(parent, 'VOLCANO BLAST', 'Ride VOLCANO BLAST', V(-1812, PAVE, z - 4.6), V(-1812, PAVE, z - 7), { ...SPECS.volcano(), cars: lavaCars(5) }, [-0.05], 6, hang);
  // ---------- BAT FLIP ----------
  const { cars, flips } = batCars(4), turn = { f: (_s: number) => 0 }, flip: Sit = { xs: [-WING.x, WING.x], feet: 0.5, turn: (s) => turn.f(s), flips, y: 2.6, x: -3.9, tip: -0.13, look: 0.16, far: 12, pose: (kid, t, up) => { arms(kid, up, [-1.0, 0.1, -0.9], [-2.9, 0.4, -0.1]); legs(kid, (i) => [-1.42, 1.2 + Math.sin(t * 3 + i * 2) * 0.25]); } };
  const bat = new TrackRide(parent, 'BAT FLIP', 'Ride BAT FLIP', V(-1951, PAVE, z - 6), V(-1951, PAVE, z - 8.4), { ...SPECS.bat(), cars }, [WING.z], 4, flip);
  { // how far the seats have turned (in whole turns, forward) at some places on the way; soft in between
    const t = bat.track, a = t.at, H = a('hills'), R = a('roll'), W = (R - H) / 3, keys: [number, number][] = [[0, 0], [a('lift') + 60, 0], [a('lift') + 120, -0.07], [a('top') - 14, -0.07], [a('top') + 14, 0.12], [a('hinge') + 8, 0.12], [a('pull'), 0], [a('back') - 6, 0], [a('back1') - 6, -1], [a('shot') - 8, -1], [a('shot1') - 10, -2], [a('knot') + 20, -2], [a('knot1') - 10, 0], [H + W * 0.35, 0], [H + W * 1.05, 1], [H + W * 1.4, 1], [H + W * 2.1, 2], [H + W * 2.35, 2], [R - 4, 3], [t.length, 3]];
    turn.f = (s) => { s = ((s % t.length) + t.length) % t.length; let i = 1; while (i < keys.length - 1 && keys[i][0] < s) i++; const [s0, v0] = keys[i - 1], [s1, v1] = keys[i], u = Math.max(0, Math.min(1, (s - s0) / (s1 - s0))); return (v0 + (v1 - v0) * u * u * (3 - 2 * u)) * PI * 2; };
  }
  // ---------- stations ----------
  sign(station(parent, k, -1642, z, true, -1, 24, 'MANTA DIVE', '#16307f', '#7fe9ff', 0x2f8fe0, { half: 3.9, roof: 5.7 }));
  sign(station(parent, k, -1812, z, true, -1, 28, 'VOLCANO BLAST', '#7a1a12', '#ffd24a', 0xd3421f, { half: 3.9, roof: 6.4 }));
  sign(station(parent, k, -1951, z, true, -1, 26, 'BAT FLIP', '#24143f', '#7bff5c', 0x5b3a9e, { half: 5.2, roof: 7.4 }));
  // ---------- stars ----------
  { const t = manta.track; manta.stars = new Stars(manta.group, t, [[0, t.at('top') + 6], [t.at('pretzel1') + 10, t.at('splash') + 24], [t.at('wreck') - 10, t.at('wreck1') + 6], [t.at('out') - 18, t.at('out') + 12], [t.at('brake') - 14, t.length]], { x: 0, side: 1.75, y: -1.75, up: -2.3, hand: -1 }); }
  { const t = volcano.track; volcano.stars = new Stars(volcano.group, t, [[0, t.at('go') + 30], [t.at('mouth') - 26, t.at('hall') + 6], [t.at('up') - 10, t.at('sky1') + 20], [t.at('skull') - 4, t.at('eye') + 34], [t.at('brake') - 14, t.length]], { x: -0.55, side: 1.6, y: -2.2, up: -1.4, hand: -1.2 }); }
  { const t = bat.track; bat.stars = new Stars(bat.group, t, [[0, t.at('pull') + 50], [t.at('out') - 24, t.at('out') + 14], [t.at('brake') - 14, t.length]], { x: -WING.x, side: 1.6, y: 1.5, up: 3.0, hand: 0.6 }); }
  volcano.burners([[0, 0, -1.0, -1.5, 0.5, 5], [5, 0, -1.0, -3.6, 0.9, 9]]); bat.burners([[4, 0, 0.7, -2.4, 0.7, 7]]);

  // ---------- the big moments ----------
  const at = () => k.player.mesh.position.clone().add(V(0, 1, 0)), who = (i: number, s = 1) => monsterVoice(i, s), count = (r: TrackRide, m: string) => r.moment(m, '3', -20).moment(m, '2', -13).moment(m, '1', -6).moment(m, 'go');
  const start = (m: string) => { if (m === '3' || m === '2' || m === '1') { bigText(m); return true; } if (m === 'go') { bigText('GO!'); setTimeout(() => bigText(''), 700); k.cam.kick(0.2, 0.7); } return m === 'go'; };
  count(manta, 'lift').moment('top').moment('pretzel').moment('fall').moment('wreck', 'ship', -12).moment('roll', 'shark', -8).moment('arms').moment('out').moment('heart').moment('heart1');
  manta.onMoment = (m) => {
    if (start(m)) return;
    if (m === 'top') say('You are flying! Now hold on tight!', who(41)); if (m === 'pretzel') { k.cam.kick(0.1, 0.5); sfx('swish', { vol: 0.9, rate: 0.6 }); }
    if (m === 'fall') say('Hold your breath!', who(41)); if (m === 'ship') say('A sunken ship!', who(12)); if (m === 'shark') say('SHARK!', who(12)); if (m === 'arms') say('Hello! I have eight arms to hug you!', { who: 'granny' });
    if (m === 'out') say('Woohoo! We are out!', who(12)); if (m === 'heart' || m === 'heart1') { k.sp.burst(at(), 70, [0xff5ca8, 0xff8fc7, 0xff3d6e], 6, 0.18, -1); if (m === 'heart') { sfx('harp', { vol: 0.6 }); } }
  };
  count(volcano, 'go').moment('mouth', 'mouth', -46).moment('hall', 'king', 20).moment('up', 'uhoh', -30).moment('blast').moment('sky').moment('dive').moment('coil', 'coil', -20).moment('skull', 'skull', -6).moment('eye').moment('roll').moment('roll2');
  volcano.onMoment = (m) => {
    if (start(m)) return;
    if (m === 'mouth') say('It is going to eat us!', who(21)); if (m === 'king') say('Who tickles my belly? Out with you!', { who: 'grumbo' }); if (m === 'uhoh') say('Uh oh. I feel a burp coming!', { who: 'grumbo' });
    if (m === 'blast') { k.cam.kick(0.45, 1.6); bigText('BOOM!'); setTimeout(() => bigText(''), 900); sfx('boom', { vol: 1, rate: 0.6 }); k.sp.burst(at(), 90, [0xffc928, 0xff6a1a, 0xff3d3d], 12, 0.26, -3); }
    if (m === 'sky') say('Waaaah!', who(21)); if (m === 'dive') k.cam.kick(0.15, 0.6); if (m === 'coil') say('Round and round and round and round!', who(33)); if (m === 'skull') say('In at the ear!', who(33)); if (m === 'eye') { say('And out of the eye!', who(33)); k.sp.burst(at(), 50, [0xff3d3d, 0x7bff5c], 6, 0.16, -1); }
    if (m === 'roll' || m === 'roll2') k.sp.burst(at(), 40, undefined, 6, 0.14, -1);
  };
  count(bat, 'lift').moment('top').moment('back').moment('back', 'over', 24).moment('shot', 'fire', 1).moment('knot').moment('hills').moment('roll');
  bat.track.tips.push(...([[0.2, 'hang'], [1.7, 'creak'], [3.6, 'down'], [5.0, 'drop']] as const).map(([t, m]) => ({ t, f: () => { if (bat.track.kid) bat.onMoment(m); else if (m === 'drop' && at().distanceTo(V(-1996, 60, 150)) < 260) sfx('whistle', { at: V(-1996, 90, 150), near: 60 }); } })));
  bat.onMoment = (m) => {
    if (start(m)) return;
    if (m === 'top') say('Why does the track stop here?', who(52)); if (m === 'hang') sfx('thump', { vol: 1, rate: 0.7 }); if (m === 'creak') { sfx('whine', { vol: 0.7, rate: 0.5 }); say('Uh oh. It is tipping!', who(52)); k.cam.kick(0.06, 2.4); } if (m === 'down') say('Look at me! Hee hee hee!', { who: 'queen' }); if (m === 'drop') { k.cam.kick(0.2, 0.7); say('Aaaaaah!', who(52)); }
    if (m === 'back') { k.cam.kick(0.25, 0.8); sfx('jet', { vol: 0.7 }); } if (m === 'over') say('We are upside down!', who(17)); if (m === 'fire') { k.cam.kick(0.35, 0.9); sfx('boom', { vol: 0.7, rate: 1.2 }); } if (m === 'knot') say('It is tied in a knot!', who(17));
    if (m === 'hills' || m === 'roll') k.sp.burst(at(), 50, [0x7bff5c, 0xb06cff, 0xffe14d], 6, 0.15, -1);
  };
  for (const r of [manta, volcano, bat]) for (const m of r.track.neon) glow(m, 1.1);
  return { manta, volcano, bat };
}
