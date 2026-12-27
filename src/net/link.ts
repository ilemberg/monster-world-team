// How two browsers of the family talk. They call each other at the family's meeting place (a channel of the server
// whose name only the code gives away), then talk directly, browser to browser: on one computer nothing leaves the
// computer, in one house nothing leaves the house. As long as there is no direct way, everything goes through
// the meeting place instead, a little less often.
import { RealtimeClient, type RealtimeChannel } from '@supabase/realtime-js';
import { openBytes, seal, sealBytes, unseal, type Lock } from './family';
import { KEY, SERVER, online } from './server';

/** what is told about oneself when calling */
export interface Hello { id: string; born: number; name: string; /** when this game was built: an older one loads again */ build: number }
type Letter = { k: 'hi' | 'yo'; me: Hello } | { k: 'bye' } | { k: 'offer' | 'answer'; sdp: string } | { k: 'say'; x: unknown };
/** a direct way is looked for this often, in seconds after the last try */
const TRIES = [9, 15, 30, 60, 120];
/** somebody who said nothing for this long is gone (seconds) */
const LOST = 34;

export class Link {
  /** directly, browser to browser */ direct = false;
  heard = performance.now();
  private pc: RTCPeerConnection | null = null; private sure: RTCDataChannel | null = null; private quick: RTCDataChannel | null = null;
  private tries = 0; private next = 0; private down = 0;
  constructor(readonly hello: Hello, private meet: Meeting) { this.next = this.first ? 0 : performance.now() + 14_000; }
  /** of two browsers the one with the smaller name calls */
  private get first() { return this.meet.me.id < this.hello.id; }

  private make() {
    this.pc?.close(); const pc = (this.pc = new RTCPeerConnection({ iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] }));
    this.sure = pc.createDataChannel('sure', { negotiated: true, id: 1 }); this.quick = pc.createDataChannel('quick', { negotiated: true, id: 2, ordered: false, maxRetransmits: 0 }); this.quick.binaryType = 'arraybuffer';
    const mine = () => this.pc === pc, lost = () => { if (!mine() || !this.direct) return; this.direct = false; this.heard = Math.min(this.heard, performance.now() - (LOST - 8) * 1000); /* gone in 8 seconds, unless there is news the other way */ this.tries = 0; this.next = performance.now() + (this.first ? 500 : 6000); };
    this.sure.onopen = () => { if (mine()) { this.direct = true; this.tries = 0; this.heard = performance.now(); } }; this.sure.onclose = lost;
    this.sure.onmessage = (e) => { this.heard = performance.now(); let x: unknown; try { x = JSON.parse(e.data); } catch { return; } this.meet.said(this, x); };
    this.quick.onmessage = (e) => { this.heard = performance.now(); this.meet.onQuick(this, e.data as ArrayBuffer); };
    pc.onconnectionstatechange = () => { if (pc.connectionState === 'failed' || pc.connectionState === 'closed') lost(); this.down = pc.connectionState === 'disconnected' ? performance.now() : 0; };
    return pc;
  }
  /** all the ways this browser can be reached, or those found after a moment */
  private async ready(pc: RTCPeerConnection) { if (pc.iceGatheringState !== 'complete') await Promise.race([new Promise<void>((r) => pc.addEventListener('icegatheringstatechange', () => { if (pc.iceGatheringState === 'complete') r(); })), new Promise((r) => setTimeout(r, 1500))]); return pc.localDescription!.sdp; }
  private async call() { try { const pc = this.make(); await pc.setLocalDescription(await pc.createOffer()); this.meet.write(this.hello.id, { k: 'offer', sdp: await this.ready(pc) }); } catch { /* it tries again */ } }
  async letter(l: Letter) {
    try {
      if (l.k === 'offer') { const pc = this.make(); this.next = performance.now() + 14_000; await pc.setRemoteDescription({ type: 'offer', sdp: l.sdp }); await pc.setLocalDescription(await pc.createAnswer()); this.meet.write(this.hello.id, { k: 'answer', sdp: await this.ready(pc) }); }
      else if (l.k === 'answer' && this.pc?.signalingState === 'have-local-offer') await this.pc.setRemoteDescription({ type: 'answer', sdp: l.sdp });
    } catch { /* it tries again */ }
  }
  /** a few times a second */
  tick(now: number) {
    if (this.down && now - this.down > 5000) { this.down = 0; this.direct = false; this.next = 0; }
    if (!this.direct && now > this.next && this.first) { this.next = now + TRIES[Math.min(this.tries++, TRIES.length - 1)] * 1000; void this.call(); }
    return now - this.heard < LOST * 1000;
  }
  /** something that has to arrive */
  say(x: unknown) { if (this.direct && this.sure?.readyState === 'open') this.sure.send(JSON.stringify(x)); else this.meet.write(this.hello.id, { k: 'say', x }); }
  /** something that is old the moment the next one comes */
  move(b: Uint8Array<ArrayBuffer>) { if (this.quick?.readyState === 'open' && this.quick.bufferedAmount < 20_000) this.quick.send(b); }
  close() { this.pc?.close(); this.pc = null; this.direct = false; }
}

/** The family's meeting place. */
export class Meeting {
  links = new Map<string, Link>();
  /** joined, so others can call */ open = false;
  onHi: (l: Link) => void = () => {}; onBye: (l: Link) => void = () => {};
  onSay: (l: Link, x: unknown) => void = () => {}; onQuick: (l: Link, b: ArrayBuffer) => void = () => {};
  private client: RealtimeClient | null = null; private ch: RealtimeChannel | null = null; private hiT = 0; private gone = new Map<string, number>(); private early = new Map<string, Letter[]>();

  constructor(private lock: Lock, readonly me: Hello) {
    if (!online) return;
    this.client = new RealtimeClient(`${SERVER.replace(/^http/, 'ws')}/realtime/v1`, { params: { apikey: KEY } });
    this.join(); setInterval(() => this.tick(), 250);
    addEventListener('pagehide', () => this.bye());
  }
  private join() {
    const ch = (this.ch = this.client!.channel(lockName(this.lock), { config: { broadcast: { self: false, ack: false }, private: false } }));
    ch.on('broadcast', { event: 'l' }, ({ payload: p }) => { if (p.to && p.to !== this.me.id) return; void unseal<Letter>(this.lock, p.b).then((l) => this.got(p.from, l), () => {}); });
    ch.on('broadcast', { event: 'm' }, ({ payload: p }) => { const k = this.links.get(p.from); if (!k || k.direct) return; void openBytes(this.lock, p.b).then((b) => { k.heard = performance.now(); this.onQuick(k, b); }, () => {}); });
    ch.subscribe((s) => { this.open = s === 'SUBSCRIBED'; if (this.open) this.hiT = 0; });
  }
  /** `yo` tells who I am, `hi` also asks who is there */ private hello(k: 'hi' | 'yo', to?: string) { this.write(to, { k, me: this.me }); }
  said(k: Link, x: unknown) { if ((x as { bye?: boolean })?.bye) this.drop(k.hello.id); else this.onSay(k, x); }
  private got(from: string, l: Letter) {
    if (from === this.me.id) return;
    if (l.k === 'bye') { this.drop(from); return; }
    let k = this.links.get(from);
    if (l.k === 'hi' || l.k === 'yo') {
      if ((this.gone.get(from) ?? 0) > performance.now()) { this.early.delete(from); return; }
      const met = !!k; if (!k) { k = new Link(l.me, this); this.links.set(from, k); this.onHi(k); }
      k.heard = performance.now(); if (l.k === 'hi' || !met) this.hello('yo', from); const w = this.early.get(from); this.early.delete(from); for (const q of w ?? []) this.got(from, q); return;
    }
    if (!k) { const w = this.early.get(from); if (w) { if (w.length < 60) w.push(l); } else { this.early.set(from, [l]); this.hello('hi', from); } return; } // somebody we have not met yet: read it once we have
    k.heard = performance.now(); if (l.k === 'say') this.said(k, l.x); else void k.letter(l);
  }
  private drop(id: string) { const k = this.links.get(id); if (!k) return; k.close(); this.links.delete(id); this.gone.set(id, performance.now() + 3000); this.onBye(k); }
  private tick() {
    const now = performance.now(); for (const [id, k] of this.links) if (!k.tick(now)) this.drop(id);
    if (this.open && now > this.hiT) { this.hello(this.hiT ? 'yo' : 'hi'); this.hiT = now + 30_000; }
  }
  /** a locked letter to one browser of the family, or to all */
  write(to: string | undefined, l: Letter) { if (!this.open) return; void seal(this.lock, l).then((b) => this.ch?.send({ type: 'broadcast', event: 'l', payload: { from: this.me.id, to, b } })); }
  /** How the child moves, to everybody: straight to those there is a direct way to, once through the meeting place for all others
   *  (the free plan counts every copy, so the more there are, the less often). */
  move(m: Uint8Array<ArrayBuffer>) {
    let slow = false; for (const k of this.links.values()) if (k.direct) k.move(m); else slow = true;
    const now = performance.now(); if (!slow || !this.open || now < this.slowT) return; this.slowT = now + 125 * this.links.size + 125; void sealBytes(this.lock, m).then((b) => this.ch?.send({ type: 'broadcast', event: 'm', payload: { from: this.me.id, b } }));
  }
  private slowT = 0;
  bye() { for (const k of this.links.values()) k.say({ bye: true }); this.write(undefined, { k: 'bye' }); }
  close() { this.bye(); for (const id of [...this.links.keys()]) this.drop(id); void this.client?.disconnect(); this.open = false; }
}
const lockName = (l: Lock) => `w:${l.room}`;
