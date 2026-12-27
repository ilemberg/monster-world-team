// How the three wild coasters run: which stretches turn over, where the motors are, how fast.
import * as THREE from 'three';
import type { TrackSpec } from './track';
import { bayAt, BOOM, SKULL } from './bay';
import { LAND } from './ride';
import { manta, volcano, bat, coilUp, knotUp } from './wildLines';

type Spec = Omit<TrackSpec, 'cars'>;
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
export const bayGround = (x: number, z: number) => bayAt(x, z) ?? LAND;
/** no posts here: inside the mountain and the skull */
const free = (x: number, z: number) => Math.hypot(x - BOOM.x, z - BOOM.z) > BOOM.r - 4 && Math.hypot(x - SKULL.x, z - SKULL.z) > 30 && z > -50;
export const SPECS: Record<'manta' | 'volcano' | 'bat', () => Spec> = {
  manta: () => ({ lay: manta(), look: { rail: 0x5ce1e6, spine: 0x2456d6, post: 0xdfe9ff, tie: 0xffffff, hang: true }, ground: bayGround, clear: free, every: 26, loops: ['pretzel', 'heart'], rolls: [['roll', 1]],
    pulls: [['home', 'lift', 6], ['lift', 'top', 15, 9], ['top', 'pretzel', 11, 8], ['splash', 'arms1', 21, 14], ['arms1', 'out', 30, 16], ['back', 'brake', 15, 7]], gap: 4.4, lead: 10, seat: V(-0.95, -1.75, 0.2), drag: 0.0005, low: 11, top: 40 }),
  volcano: () => ({ lay: volcano(), look: { rail: 0xffc928, spine: 0xd3321f, post: 0x3a3142, tie: 0x2a2331, hang: true }, ground: bayGround, clear: free, every: 24, rolls: [['roll', 1], ['roll2', -1]], twists: [['sky', 'sky1', 0.5]],
    aims: [{ from: 'coil', to: 'coil1', up: (_p, u) => coilUp(u * Math.PI * 2) }],
    pulls: [['home', 'lift', 6], ['go', 'mouth', 36, 16], ['mouth', 'hall', 24, 12], ['hall', 'up', 18, 9], ['up', 'sky', 39, 34], ['low', 'coil', 27, 9], ['coil', 'coil1', 24, 14], ['home2', 'roll', 24, 6], ['roll21', 'brake', 15, 6]], gap: 4, lead: 9, seat: V(-0.55, -2.35, 0), drag: 0.0005, low: 12, top: 46 }),
  bat: () => ({ lay: bat(), look: { rail: 0x9bff5c, spine: 0x3b1d66, post: 0x4a3a78, tie: 0x1f1533 }, ground: bayGround, clear: free, every: 20, loops: ['flip'], rolls: [['roll', 1]], tilt: { at: 'hinge', len: 20, secs: 5.2 },
    aims: [{ from: 'knot', to: 'knot1', up: knotUp }],
    pulls: [['home', 'lift', 6], ['lift', 'top', 19, 9], ['top', 'hinge', 5, 7], ['out', 'flip', 31, 16], ['back', 'back1', 23, 18], ['shot', 'shot1', 37, 20], ['knot', 'knot1', 26, 5], ['roll1', 'brake', 15, 6]], gap: 4.6, lead: 4, seat: V(-2.75, 0.9, 0.3), drag: 0.0005, low: 11, top: 46 }),
};
