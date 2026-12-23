// The words the parts of mission 7 (The giant baby) are written with: how Dumpling talks and cries, how
// the ground shakes under him, and the voice of the child itself.
import * as THREE from 'three';
import { say } from '../../audio/voice';
import type { Folk } from '../isles/giant/giantIsle';
import { rand, V, type Stage } from '../tales/stage';
import { BABY_VOICE, type Dumpling } from './dumpling';
import { drops } from './nursery';

/** the child calls something out */
export const yell = (text: string) => void say(text, { who: 'kid' });
export const loud = (S: Stage, text: string) => S.k.title(text);
export const num = (n: number) => n.toLocaleString('en-US');
/** he says something in his own words */
export const ba = (S: Stage, D: Dumpling, text: string, secs = 1.7) => { D.talk = secs; void say(text, BABY_VOICE); S.k.ui.toast(`👶 ${text}`, secs + 0.8); return S.wait(secs + 0.2); };
/** Inspector Snoop comes along from the first part on */
export function snoop(S: Stage) { const a = S.a('snoop'), p = S.kid; if (!a.show || Math.hypot(a.at.x - p.x, a.at.z - p.z) > 30) { a.put(p.x + 1.7, p.z - 1); a.far = true; } a.show = 1; a.side = 1.7; a.pose = {}; return a; }
/** the ground shakes in the rhythm of his hands and knees */
export function thump(S: Stage, D: Dumpling, k = 1) { let t = 0; return S.every((dt) => { if (!D.moving) { t = 0.3; return; } t += dt * D.speed * 0.26; if (t > 1) { t = 0; const d = D.near(S.kid), f = Math.max(0, 1 - d / 60) * k; if (f > 0) { S.k.cam.kick(0.07 * f, 0.25); S.k.fx.dust(V(D.at.x + Math.sin(D.yaw) * 3, D.at.y + 0.2, D.at.z + Math.cos(D.yaw) * 3), 1); } } }); }
/** tears like two garden hoses */
export function tears(S: Stage, D: Dumpling) { const l = drops(S, 44, 0.17, 0x8fd4ff), e = V(); let t = 0; return S.every((dt) => { t += dt * 1.1; const k = D.cry; l.set(k > 0.1 ? (u, i) => { const s = i % 2 ? 1 : -1; D.eye(s, e); const f = D.yaw + s * 0.55 + Math.sin(i * 7) * 0.12, w = u * (3.4 + (i % 5) * 0.35) * k; return V(e.x + Math.sin(f) * w, e.y + 1.6 * u * k - 5.4 * u * u * (e.y - D.at.y) / 4.2, e.z + Math.cos(f) * w); } : null, t, 0.5 + k * 0.5); if (k > 0.5 && Math.random() < dt * 5) S.k.fx.splash(V(D.at.x + Math.sin(D.yaw + rand(-0.8, 0.8)) * 4, D.at.y + 0.05, D.at.z + Math.cos(D.yaw + rand(-0.8, 0.8)) * 4), D.at.y, 0.4); }); }
/** he is solid while he sits here */
export const body = (S: Stage, D: Dumpling, r = 2.2) => S.solid(new S.k.RAPIER.ColliderDesc(new S.k.RAPIER.Cylinder(2.5, r)).setTranslation(D.at.x, D.at.y + 2.5, D.at.z));
/** one push of a button for each thing, then a rest: how many were it? */
export async function count(S: Stage, how: string, at: THREE.Vector3, face: number, paint: (n: number) => void, each: (n: number) => void, max = 12) { const kid = S.k.player; let n = 0, rest = 0, was = true, k = 0; paint(0); await S.held({ how, off: () => { kid.carry = null; kid.act = null; }, step: (dt, _x, _y, push) => { k = Math.max(0, k - dt * 4); kid.carry = { x: at.x, y: at.y, z: at.z, facing: face, vx: 0, vz: 0 }; kid.act = { emo: k ? 'laugh' : 'happy', cheer: k }; if (push && !was) { n++; rest = 0; k = 1; each(n); paint(n); } was = push; rest += dt; return n < max && !(n && rest > 1.6); } }); return n; }
/** a giant of Giants' Island says something; the story goes on when it is said */
export const gsay = (S: Stage, f: Folk, text: string) => { const s = 1.1 + text.length * 0.062; f.talk = Math.min(6, s - 0.3); void say(text, f.v); S.k.ui.toast(`${f.name}: ${text}`, s); return S.wait(s); };
/** the same on a card, with buttons */
export const gtell = (S: Stage, f: Folk, face: string, text: string, buttons = ['OK!']) => { f.talk = Math.min(5, 1 + text.length * 0.06); void say(text, f.v); return S.tell(null, `<span style="color:#d6336c">${f.name}</span><br>${text}`, buttons, face, ''); };
