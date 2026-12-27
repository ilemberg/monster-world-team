// The map: a painted picture of the real land with a few big places on it. Click a place
// (or pick it with the pad) and arrows on the ground lead the way (world/guide.ts). It has a page
// for the whole world, one for the city and one for every big part (world/areas.ts), which opens by
// itself while the child is there. The round corner map is the same picture, close up. No words,
// only a name on hover.
import type * as THREE from 'three';
import type { Area } from '../world/areas';
import type { Guide } from '../world/guide';
import { sfx } from '../audio/sfx';

export interface Place { name: string; icon: string; readonly p: THREE.Vector3; /** where its picture sits on the map, if not right there */ at?: THREE.Vector3; /** how near counts as there (12) */ r?: number; /** its height matters */ high?: boolean; /** somebody stands there: arrive this many metres away, looking at them */ off?: number; /** not on the big page: its part has a map of its own */ tucked?: boolean }
const spot = (pl: Place) => pl.at ?? pl.p;

const W = 1900, H = 1069;   // the picture's own size
const MINI = 150;          // css px across
/** The city is drawn bigger than it is, and the empty land smaller, so every place has room. */
const XS = [[-2080, 0], [-1400, 180], [-262, 545], [262, 1135], [520, 1335], [1920, 1900]].map(([v, p]) => [v, p / W]), ZS = [[-1000, 0], [-262, 168], [262, 596], [560, 714], [1644, 1069]].map(([v, p]) => [v, p / H]);
const warp = (v: number, t: number[][]) => {
  if (v <= t[0][0]) return 0.015; if (v >= t[t.length - 1][0]) return 0.985;
  let i = 0; while (v > t[i + 1][0]) i++;
  return t[i][1] + (t[i + 1][1] - t[i][1]) * (v - t[i][0]) / (t[i + 1][0] - t[i][0]);
};
const PX = (x: number) => warp(x, XS) * W, PZ = (z: number) => warp(z, ZS) * H;

// ---------- finding the way ----------
const B = 44, N = 5, EDGE = 232; // streets every 44 m, five each way
type P2 = { x: number; z: number };
const dist = (a: P2, b: P2) => Math.hypot(a.x - b.x, a.z - b.z);
const inCity = (p: P2) => Math.abs(p.x) < EDGE && Math.abs(p.z) < EDGE;
/** does the straight line between two points cut through the city's buildings? */
function cuts(a: P2, b: P2) { for (let i = 0; i <= 24; i++) { const u = i / 24; if (inCity({ x: a.x + (b.x - a.x) * u, z: a.z + (b.z - a.z) * u })) return true; } return false; }

/** places with something big in the middle know the way round it */
export const detours: ((a: P2, b: P2) => P2[] | null)[] = [];
/** Corners to walk by, from a to b: along the streets inside the city, straight outside it. */
export function route(a: P2, b: P2): P2[] {
  for (const f of detours) { const w = f(a, b); if (w) return w; }
  if (dist(a, b) < 40 || !cuts(a, b)) return [b];
  const nodes: P2[] = [], id = (i: number, j: number) => (i + N) * (2 * N + 1) + j + N;
  for (let i = -N; i <= N; i++) for (let j = -N; j <= N; j++) nodes.push({ x: i * B, z: j * B });
  const link = (p: P2): number[] => {
    if (!inCity(p)) return nodes.map((_, k) => k).filter((k) => Math.max(Math.abs(nodes[k].x), Math.abs(nodes[k].z)) === N * B);
    const gx = p.x / B, gz = p.z / B, rx = Math.round(gx), rz = Math.round(gz), c = (v: number) => Math.max(-N, Math.min(N, v));
    const onX = Math.abs(gx - rx) * B < 8, onZ = Math.abs(gz - rz) * B < 8; // walking along a north-south or an east-west street
    const xs = onX ? [rx] : [Math.floor(gx), Math.ceil(gx)], zs = onZ ? [rz] : [Math.floor(gz), Math.ceil(gz)];
    return xs.flatMap((x) => zs.map((z) => id(c(x), c(z))));
  };
  const from = link(a), to = new Set(link(b)), D = nodes.map(() => Infinity), prev = nodes.map(() => -1), done = new Set<number>();
  for (const k of from) D[k] = dist(a, nodes[k]);
  const mid = id(0, 0); // the fountain is in the way there
  let best = -1, bestD = Infinity;
  for (;;) {
    let k = -1; for (let q = 0; q < nodes.length; q++) if (!done.has(q) && D[q] < Infinity && (k < 0 || D[q] < D[k])) k = q;
    if (k < 0 || D[k] >= bestD) break;
    done.add(k);
    if (to.has(k) && D[k] + dist(nodes[k], b) < bestD) { bestD = D[k] + dist(nodes[k], b); best = k; }
    const i = Math.round(nodes[k].x / B), j = Math.round(nodes[k].z / B);
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      if (Math.abs(i + di) > N || Math.abs(j + dj) > N) continue;
      const q = id(i + di, j + dj), d = D[k] + B + (q === mid ? 12 : 0); if (d < D[q]) { D[q] = d; prev[q] = k; }
    }
  }
  const out: P2[] = [b]; for (let k = best; k >= 0; k = prev[k]) out.unshift(nodes[k]);
  // the plaza is open: walk round the fountain instead of through it
  return out.map((p) => (p.x === 0 && p.z === 0 ? { x: 9, z: 9 } : p)).filter((p, i, l) => i === l.length - 1 || dist(p, a) > 7);
}

// ---------- the picture ----------
/** The real land seen from above, painted once with tools/map (run that again after the land changes). */
const picture = (file: string) => { const im = new Image(); im.decoding = 'async'; im.alt = ''; im.src = `./${file}`; return im; };

/** The big map has two pages: the whole world, and the city drawn this many times bigger. */
const ZOOM = 2.256, CITY_AT = [PX(0) / W, PZ(0) / H], CORNER = [CITY_AT[0] - 0.43 / ZOOM, CITY_AT[1] + 0.39 / ZOOM];

type Page = 'first' | 'world' | 'city' | Area;
interface Item { el: HTMLButtonElement; name: string; /** where on the sheet, 0 to 1 */ x: number; y: number; page: Page; pick: () => void; place?: Place; /** another player: always where they are */ mate?: Mate }
/** another player on the map; `place.p` is where they are now */ export interface Mate { place: Place; color: string; letter: string }

export class WorldMap {
  open = false;
  /** the maps of the parts of the world, and the one the child is in now */ areas: Area[] = []; here: Area | null = null;
  private pic: ImageBitmap | null = null; private herePic: ImageBitmap | null = null;
  private mini: HTMLCanvasElement;
  private wrap: HTMLDivElement;
  /** hide the small map (during games and screens) */
  set hideMini(h: boolean) { this.wrap.style.display = h ? 'none' : 'block'; }
  private big: HTMLDivElement;
  private sheet: HTMLDivElement;
  private clip: HTMLDivElement;
  private line: SVGPolylineElement;
  private you: HTMLDivElement;
  /** a mission's goal that is not one of the big places */
  private flag: HTMLDivElement;
  private items: Item[] = [];
  private land: HTMLDivElement;
  /** the pages of the parts, made when they are first opened */ private sheets = new Map<Area, { el: HTMLDivElement; line: SVGPolylineElement }>();
  private at: Page = 'world';
  private sel = -1;
  private me = { x: 0, z: 0, f: 0 }; /** the child inside the part (a room lies somewhere else) */ private meIn = { x: 0, z: 0, f: 0 };
  private navT = 0;
  private t = 0;

  constructor(private places: Place[], private guide: Guide) {
    const dpr = Math.min(2, devicePixelRatio || 1);
    { const im = picture('map-small.webp'); im.decode().then(() => createImageBitmap(im)).then((b) => { this.pic = b; }).catch(() => {}); }
    const st = document.createElement('style');
    st.textContent = `
#mw-map { position:fixed; inset:0; z-index:20; display:none; background:#23305aee; font-family:Fredoka,system-ui,sans-serif; }
#mw-map .sheet { position:absolute; left:50%; top:50%; aspect-ratio:${W}/${H}; width:min(94vw, 160vh); transform:translate(-50%,-50%); border-radius:28px; box-shadow:0 0 0 8px #fffbef, 0 20px 50px #0008; }
#mw-map .clip { position:absolute; inset:0; border-radius:28px; overflow:hidden; }
#mw-map .land { --z:1; --w:1; position:absolute; inset:0; transform-origin:0 0; transition:transform .45s ease-in-out; }
#mw-map .part { background:#8fd46a; } #mw-map .part.dark { background:#141a33; }
#mw-map .land > img, #mw-map .land > svg { position:absolute; inset:0; width:100%; height:100%; }
#mw-map .pl { position:absolute; transform:translate(-50%,-50%); width:calc(5.6% * var(--w) / var(--z)); aspect-ratio:1; border-radius:50%; border:0; padding:0; background:#fffbef; box-shadow:0 calc(5px / var(--z)) 0 #0003; font-size:calc(min(3.15vw, 5.35vh) * var(--w) / var(--z)); line-height:1; cursor:pointer; transition:scale .12s; }
#mw-map .pl:hover, #mw-map .pl.sel { scale:1.22; z-index:3; box-shadow:0 0 0 5px #ffc928, 0 6px 0 #0003; }
#mw-map .pl.on { background:#ffc928; }
#mw-map .pl.mate { z-index:4; color:#fff; font-weight:700; font-family:Fredoka,system-ui,sans-serif; box-shadow:0 0 0 calc(5px / var(--z)) #fff, 0 calc(9px / var(--z)) 0 #0003; } #mw-map .first .pl.mate { width:9%; font-size:min(5vw, 8.5vh); }
#mw-map .pl.door { width:calc(8.8% / var(--z)); font-size:calc(min(5.1vw, 8.6vh) / var(--z)); }
#mw-map .pl span { display:none; position:absolute; left:50%; top:106%; transform:translateX(-50%); white-space:nowrap; font-weight:600; font-size:calc(20px / var(--z)); line-height:1.2; color:#fff; background:#23305a; border-radius:.6em; padding:.2em .6em; }
#mw-map .pl:hover span, #mw-map .pl.sel span { display:block; }
#mw-map .pl.low span { top:auto; bottom:106%; } #mw-map .pl.lft span { left:25%; transform:none; } #mw-map .pl.rgt span { left:auto; right:25%; transform:none; }
#mw-map .you { position:absolute; width:calc(4% / var(--z)); aspect-ratio:1; transform:translate(-50%,-50%); z-index:2; pointer-events:none; }
#mw-map .you svg { overflow:visible; border-radius:0; }
#mw-map .ask { position:absolute; inset:0; z-index:6; display:flex; align-items:center; justify-content:center; border-radius:28px; background:#23305a77; }
#mw-map .ask > div { display:flex; flex-direction:column; gap:14px; background:#fffbef; border-radius:28px; padding:22px 30px 26px; box-shadow:0 10px 30px #0006; text-align:center; font-size:28px; color:#23305a; }
#mw-map .ask button { font:700 26px Fredoka,system-ui,sans-serif; color:#23305a; background:#fff; border:4px solid #d8dced; border-radius:18px; padding:12px 26px; cursor:pointer; }
#mw-map .ask button:first-of-type { background:#e8e2ff; } #mw-map .ask button.sel, #mw-map .ask button:hover { border-color:#ffc928; background:#fff3c4; }
#mw-map .first { background:radial-gradient(#bfe8ff,#8fc8f5); } #mw-map .first .pl { width:15%; font-size:min(8.6vw, 14.6vh); }
#mw-map .first .pl span { font-size:30px; top:94%; } #mw-map .first .pl:hover, #mw-map .first .pl.sel { scale:1.08; }
#mw-map .x { position:absolute; right:-10px; top:-10px; width:56px; height:56px; border-radius:50%; border:0; background:#ff5d73; color:#fff; font-size:24px; cursor:pointer; z-index:4; }`;
    document.head.appendChild(st);
    // ---------- the corner map ----------
    const wrap = this.wrap = document.createElement('div');
    wrap.style.cssText = `position:fixed;right:16px;top:16px;width:${MINI}px;z-index:5;cursor:pointer`;
    this.mini = document.createElement('canvas'); this.mini.width = this.mini.height = MINI * dpr;
    this.mini.style.cssText = `width:${MINI}px;height:${MINI}px;border-radius:50%;box-shadow:0 4px 14px rgba(0,0,0,.35);display:block`;
    wrap.append(this.mini); wrap.addEventListener('click', () => this.toggle()); document.body.appendChild(wrap);
    // ---------- the big map ----------
    this.big = document.createElement('div'); this.big.id = 'mw-map';
    this.sheet = document.createElement('div'); this.sheet.className = 'sheet'; this.big.appendChild(this.sheet);
    const clip = this.clip = document.createElement('div'); clip.className = 'clip'; this.sheet.appendChild(clip);
    this.land = document.createElement('div'); this.land.className = 'land'; clip.appendChild(this.land); this.land.appendChild(picture('map.webp'));
    this.line = this.dots(this.land);
    this.fill();
    this.button(this.land, 'world', 'City', '🏙️', CITY_AT[0], CITY_AT[1], () => this.page('city'), 'door');
    this.button(this.land, 'city', 'The whole world', '🌍', CORNER[0], CORNER[1], () => this.page('world'), 'door');
    this.you = document.createElement('div'); this.you.className = 'you'; this.you.innerHTML = '<svg viewBox="-20 -20 40 40"><path d="M0 -17 L13 14 L0 7 L-13 14 Z" fill="#ff4fa3" stroke="#fff" stroke-width="5" stroke-linejoin="round" paint-order="stroke"/></svg>'; this.land.appendChild(this.you);
    this.flag = document.createElement('div'); this.flag.className = 'pl on'; this.flag.style.display = 'none'; this.flag.style.pointerEvents = 'none'; this.flag.setAttribute('aria-label', 'Your goal'); const pic = document.createElement('i'); pic.style.cssText = 'position:absolute;inset:0;display:grid;place-items:center;font-style:normal'; this.flag.appendChild(pic); this.land.appendChild(this.flag);
    const close = document.createElement('button'); close.className = 'x'; close.textContent = '✖'; close.setAttribute('aria-label', 'Close the map'); close.addEventListener('click', () => this.toggle(false)); this.sheet.appendChild(close);
    this.big.addEventListener('click', (e) => { if (e.target === this.big) this.toggle(false); });
    document.body.appendChild(this.big);
  }

  /** a button for every place that has none yet: some places are added after the map is made */
  private fill() {
    for (const pl of this.places) if (!pl.tucked && !this.items.some((it) => it.place === pl && (it.page === 'world' || it.page === 'city'))) this.button(this.land, inCity(spot(pl)) ? 'city' : 'world', pl.name, pl.icon, PX(spot(pl).x) / W, PZ(spot(pl).z) / H, () => { if (this.here?.name === pl.name) this.page(this.here); else this.choose(pl); }, '', pl);
  }

  // ---------- the first page for the younger child: a few big pictures, their names said aloud ----------
  /** is it this child's map */ easy: () => boolean = () => false; /** says a name */ tell: (text: string) => void = () => {}; /** a way was picked */ onLead: () => void = () => {};
  private first: HTMLDivElement | null = null; private quest: { icon: () => string | null; go: () => void } | null = null;
  /** eight places to choose from, the mission first, and the door to the full map */
  start(places: Place[], quest: { icon: () => string | null; go: () => void }) {
    const el = this.first = document.createElement('div'); el.className = 'land first'; el.style.display = 'none'; this.clip.appendChild(el); this.quest = quest;
    const at = (i: number) => [0.2 + (i % 3) * 0.3, 0.18 + Math.floor(i / 3) * 0.305] as const;
    this.button(el, 'first', 'Mission', '⭐', ...at(0), () => { this.toggle(false); quest.go(); });
    places.forEach((pl, i) => this.button(el, 'first', pl.name, pl.icon, ...at(i + 1), () => this.choose(pl), '', pl));
    this.button(el, 'first', 'All places', '🗺️', ...at(places.length + 1), () => this.page(this.usual()));
  }
  private usual(): Page { return this.here ?? (inCity(this.me) ? 'city' : 'world'); }
  private speak(i: number) { if (this.easy() && this.items[i]) this.tell(this.items[i].name); }

  /** the dotted line of the way */
  private dots(on: HTMLElement) {
    const NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg'), l = document.createElementNS(NS, 'polyline'); svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    for (const [k, v] of Object.entries({ fill: 'none', stroke: '#ff4fa3', 'stroke-width': '12', 'stroke-dasharray': '4 24', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' })) l.setAttribute(k, v);
    svg.appendChild(l); on.appendChild(svg); return l;
  }
  private button(on: HTMLElement, page: Page, name: string, icon: string, x: number, y: number, pick: () => void, look = '', place?: Place) {
    const b = document.createElement('button'); b.className = `pl ${look}`; b.style.left = `${x * 100}%`; b.style.top = `${y * 100}%`; b.textContent = icon; b.setAttribute('aria-label', name);
    const s = document.createElement('span'); s.textContent = name; b.appendChild(s); b.addEventListener('click', pick); b.addEventListener('mouseenter', () => { if (this.easy() && this.open) this.tell(name); }); on.appendChild(b); this.items.push({ el: b, name, x, y, page, pick, place });
  }
  /** where a spot is on the picture of a part, 0 to 1 */
  private static on(a: Area, p: P2) { const c = (v: number) => Math.max(0.03, Math.min(0.97, v)); return { x: c((p.x - a.x) / a.w + 0.5), y: c((p.z - a.z) / (a.w * H / W) + 0.5) }; }
  private part(a: Area) {
    let s = this.sheets.get(a); if (s) return s; const el = document.createElement('div'); el.className = `land part${a.room ? ' dark' : ''}`; el.appendChild(picture(`areas/${a.id}.webp`)); this.clip.appendChild(el); s = { el, line: this.dots(el) }; this.sheets.set(a, s);
    for (const pl of a.places) { const q = WorldMap.on(a, spot(pl)); this.button(el, a, pl.name, pl.icon, q.x, q.y, () => this.choose(pl), '', pl); }
    this.button(el, a, 'The whole world', '🌍', 0.055, 0.905, () => this.page('world'), 'door'); return s;
  }

  // ---------- the other players ----------
  /** hop to a friend */ onMate: (pl: Place) => void = () => {}; private mates: Mate[] = [];
  /** who else is in the world now */
  setMates(l: Mate[]) {
    for (const it of this.items) if (it.mate) it.el.remove(); this.items = this.items.filter((it) => !it.mate); this.mates = l; this.sel = -1;
    for (const m of l) { this.button(this.land, this.at, m.place.name, m.letter, 0.5, 0.5, () => { this.toggle(false); this.onMate(m.place); }); const it = this.items[this.items.length - 1]; it.mate = m; it.el.classList.add('mate'); it.el.style.background = m.color; }
  }
  private placeMates() {
    for (const it of this.items) if (it.mate) {
      const p = it.mate.place.p, a = typeof this.at === 'string' ? null : this.at, first = this.at === 'first', q = first ? { x: 0.94, y: 0.5 } : a ? WorldMap.on(a, p) : { x: PX(p.x) / W, y: PZ(p.z) / H }, here = first || (a ? a.has(p) : this.at === 'world' || inCity(p));
      it.x = q.x; it.y = q.y; it.page = this.at; it.el.style.display = here ? 'block' : 'none'; const on = first ? this.first! : a ? this.sheets.get(a)!.el : this.land; if (it.el.parentElement !== on) on.appendChild(it.el); it.el.style.left = `${q.x * 100}%`; it.el.style.top = `${q.y * 100}%`; it.el.classList.toggle('low', q.y > 0.8); it.el.classList.toggle('rgt', q.x > 0.86);
    }
  }
  /** Pick a place, or pick it again to forget it. */
  private choose(pl: Place) { if (this.canHop?.(pl)) this.ask(pl); else if (this.canFly?.(pl) && this.guide.picked?.name !== pl.name) this.ask(pl, true); else this.lead(pl); }
  /** the Hopper (mission 5): can it bring the child there, and do it */ canHop: ((pl: Place) => boolean) | null = null; onHop: (pl: Place) => void = () => {};
  /** an island with a plane of its own: the plane can take the child there right now */ canFly: ((pl: Place) => boolean) | null = null; onFly: (pl: Place) => void = () => {};
  private card: HTMLDivElement | null = null; private cardSel = 0;
  /** with the Hopper, or to an island with a plane, there are two ways to get to a place */
  private ask(pl: Place, plane = false) {
    this.shut(); const c = this.card = document.createElement('div'), on = this.guide.picked?.name === pl.name; c.className = 'ask'; const box = document.createElement('div'), h = document.createElement('b'); h.textContent = `${pl.icon} ${pl.name}`; box.appendChild(h);
    for (const [text, use] of [[plane ? '✈️ Fly there!' : '🌀 Hop!', () => { this.toggle(false); if (plane) this.onFly(pl); else this.onHop(pl); }], [on ? '✖ Forget the way' : '🧭 Show me the way', () => this.lead(pl)]] as const) { const b = document.createElement('button'); b.textContent = text; b.addEventListener('click', () => { this.shut(); use(); }); box.appendChild(b); }
    c.addEventListener('click', (e) => { if (e.target === c) this.shut(); }); c.appendChild(box); this.sheet.appendChild(c); this.cardSel = 0; this.mark(); this.navT = 0.25; if (this.easy()) this.tell(`${pl.name}! ${plane ? 'Fly' : 'Hop'} there, or go with Boo?`);
  }
  private mark() { this.card?.querySelectorAll('button').forEach((b, i) => b.classList.toggle('sel', i === this.cardSel)); }
  private shut() { this.card?.remove(); this.card = null; }
  /** Esc or the pad's back button: first the question goes away, then the map */
  back() { if (this.card) this.shut(); else if (this.first && this.easy() && this.at !== 'first') this.page('first'); else this.toggle(false); }
  private lead(pl: Place) { if (this.guide.picked?.name === pl.name) this.guide.clear('pick'); else { this.guide.go(pl, 'pick'); this.toggle(false); this.onLead(); } }

  toggle(on = !this.open) { if (on !== this.open) sfx(on ? 'open' : 'close');
    this.open = on; this.big.style.display = on ? 'block' : 'none'; this.shut();
    if (on) { this.fill(); this.land.style.transition = 'none'; this.page(this.first && this.easy() ? 'first' : this.usual()); void this.land.offsetWidth; this.land.style.transition = ''; }
  }

  /** Turn to the city, a part of the world, or back to the whole world. */
  private page(to: Page) {
    this.at = to; this.sel = -1; const town = to === 'city', z = town ? ZOOM : 1, st = this.land.style, part = typeof to === 'string' ? null : this.part(to);
    st.setProperty('--z', String(z)); st.setProperty('--w', town ? '0.96' : '1'); st.transform = town ? `translate(${(0.5 - CITY_AT[0] * z) * 100}%, ${(0.5 - CITY_AT[1] * z) * 100}%) scale(${z})` : 'none';
    const first = to === 'first'; if (this.first) this.first.style.display = first ? 'block' : 'none'; st.display = part || first ? 'none' : 'block'; for (const [, s] of this.sheets) s.el.style.display = s === part ? 'block' : 'none'; (part?.el ?? this.land).append(this.you, this.flag);
    for (const it of this.items) if (typeof it.page === 'string' && !it.mate) it.el.style.display = it.page === to ? 'block' : 'none';
    if (first) { const i = this.items.findIndex((q) => q.page === 'first'), b = this.items[i], icon = this.quest?.icon(); b.el.style.display = icon ? 'block' : 'none'; if (icon) b.el.firstChild!.textContent = icon; this.sel = icon ? i : i + 1; this.paint(); this.placeMates(); this.speak(this.sel); return; }
    this.spread(to); this.paint(); this.placeMates();
  }

  /** Where the pictures of a page sit: right on their place, moved apart a little where two would cover each other. */
  private spread(to: Page) {
    const L = this.items.filter((it) => it.page === to && !it.mate), z = to === 'city' ? ZOOM : 1, big = 0.044 / z, small = (to === 'city' ? 0.0269 : 0.028) / z, k = H / W;
    for (const it of L) { if (typeof to !== 'string' && it.place) Object.assign(it, WorldMap.on(to, spot(it.place))); else if (it.place) { it.x = PX(spot(it.place).x) / W; it.y = PZ(spot(it.place).z) / H; } }
    for (let n = 0; n < 60; n++) {
      let moved = false; for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) {
        const a = L[i], b = L[j], r = (a.place ? small : big) + (b.place ? small : big); let dx = b.x - a.x, dy = (b.y - a.y) * k; const d = Math.hypot(dx, dy); if (d >= r) continue; if (d < 1e-4) { dx = Math.cos(i * 2.4 + j); dy = Math.sin(i * 2.4 + j); } else { dx /= d; dy /= d; }
        const m = (r - d) * 0.52, wa = !a.place ? 0 : b.place ? 0.5 : 1, wb = !b.place ? 0 : a.place ? 0.5 : 1; a.x -= dx * m * wa; a.y -= dy * m * wa / k; b.x += dx * m * wb; b.y += dy * m * wb / k; moved = true;
      }
      if (!moved) break; for (const it of L) if (to !== 'city') { it.x = Math.max(0.03, Math.min(0.97, it.x)); it.y = Math.max(0.05, Math.min(0.95, it.y)); }
    }
    for (const it of L) { it.el.style.left = `${it.x * 100}%`; it.el.style.top = `${it.y * 100}%`;
      // the name stays on the picture: above the place at the lower edge, to the inside at the sides
      const x = to === 'city' ? 0.5 + (it.x - CITY_AT[0]) * ZOOM : it.x, y = to === 'city' ? 0.5 + (it.y - CITY_AT[1]) * ZOOM : it.y, c = it.el.classList; c.toggle('low', y > 0.83); c.toggle('lft', x < 0.13 || typeof to !== 'string' && x < 0.16); c.toggle('rgt', x > 0.86);
    }
  }

  /** Show what is picked. */
  paint() {
    const d = this.guide.dest, town = !!d && inCity(d.p), a = d && this.areas.find((q) => q.places.some((p) => p === d));
    this.items.forEach((it, i) => { it.el.classList.toggle('on', !!d && (it.place === d || !!it.place && it.name === d.name || (it.name === 'City' && town) || (typeof it.page === 'string' && it.name === a?.name))); it.el.classList.toggle('sel', i === this.sel); });
  }

  /** The pad drives the big map: push the stick towards a place, then choose it. */
  nav(a: { moveX: number; moveY: number; action: boolean }, dt: number) {
    this.navT -= dt;
    const l = Math.hypot(a.moveX, a.moveY);
    if (this.card) { if (l > 0.55 && this.navT <= 0) { this.cardSel = 1 - this.cardSel; this.mark(); this.navT = 0.3; if (this.easy()) this.tell(this.cardSel ? 'Show me the way!' : 'Hop!'); } if (l < 0.4 && this.navT < 0.1) this.navT = 0; if (a.action) this.card.querySelectorAll('button')[this.cardSel]?.click(); return; }
    if (l < 0.4) this.navT = 0;
    if (l > 0.55 && this.navT <= 0) {
      const from = this.sel >= 0 ? this.items[this.sel] : typeof this.at === 'string' ? { x: PX(this.me.x) / W, y: PZ(this.me.z) / H } : WorldMap.on(this.at, this.meIn); let b = -1, bs = Infinity;
      this.items.forEach((it, i) => {
        const dx = (it.x - from.x) * W, dz = (it.y - from.y) * H, d = Math.hypot(dx, dz); if (i === this.sel || it.page !== this.at || d < 1 || it.el.style.display === 'none') return;
        const along = (dx * a.moveX - dz * a.moveY) / (d * l); if (along < 0.5) return; const s = d * (2 - along); if (s < bs) { bs = s; b = i; }
      });
      if (b >= 0) { this.sel = b; this.paint(); this.speak(b); } this.navT = 0.3;
    }
    if (a.action && this.sel >= 0) this.items[this.sel].pick();
  }

  /**
   * Each frame. at: where the child is (or their car, boat, plane; the door of the building they're in),
   * inside: where they are in the room they are in, facing: which way they face.
   */
  update(dt: number, at: P2, facing: number, inside: P2 | null, here: Area | null) {
    this.t += dt; this.me = { x: at.x, z: at.z, f: facing }; this.meIn = { ...(inside ?? at), f: facing };
    if (here !== this.here) { this.here = here; this.herePic = null; if (here) { const im = picture(`areas/${here.id}.webp`); im.decode().then(() => createImageBitmap(im)).then((b) => { if (this.here === here) this.herePic = b; else b.close(); }).catch(() => {}); } }
    this.drawMini(); if (!this.open) return; if (this.mates.length) this.placeMates();
    const d = this.guide.dest, a = typeof this.at === 'string' ? null : this.at, on = (p: P2) => (a ? WorldMap.on(a, p) : { x: PX(p.x) / W, y: PZ(p.z) / H }), set = (el: HTMLElement, q: P2 | null) => { el.style.display = q ? 'block' : 'none'; if (q) { const p = on(q); el.style.left = `${p.x * 100}%`; el.style.top = `${p.y * 100}%`; } };
    // on the page of another part the child is not to be seen
    const mine = this.at !== 'first' && (a ? a === this.here : true), me = a ? this.meIn : this.me; set(this.you, mine ? me : null); this.you.style.rotate = `${180 - facing * 180 / Math.PI}deg`;
    const same = !!d && mine && (!!a || !inside), line = a ? this.sheets.get(a)!.line : this.line, to = this.guide.leg?.p ?? d?.p; set(this.flag, d && to && same && !this.items.some((q) => q.page === this.at && (q.place === d || q.name === d.name)) && (!a || a.has(to) || !!a.room) ? to : null); this.flag.firstElementChild!.textContent = d?.icon ?? '';
    line.setAttribute('points', same ? [me, ...this.guide.ahead].map((p) => { const q = on(p); return `${q.x * W},${q.y * H}`; }).join(' ') : ''); line.setAttribute('stroke-dashoffset', String(-this.t * 40));
  }

  private drawMini() {
    const c = this.mini, x = c.getContext('2d')!, S = c.width, R = S / 2, dpr = S / MINI, A = this.herePic ? this.here : null, s = (A ? 1.25 : 0.6) * dpr;
    // on the picture of a part everything is in metres, on the painted world in its own pixels
    const me = A ? this.meIn : this.me, X = A ? (v: number) => v - A.x : PX, Z = A ? (v: number) => v - A.z : PZ, mx = X(me.x), mz = Z(me.z), pic = A ? this.herePic : this.pic, w = A ? A.w : W, h = A ? A.w * H / W : H, x0 = A ? -w / 2 : 0, z0 = A ? -h / 2 : 0;
    x.save(); x.clearRect(0, 0, S, S); x.beginPath(); x.arc(R, R, R - 2 * dpr, 0, 7); x.clip();
    x.fillStyle = A?.room ? '#2a3156' : A?.sea ? '#4aa3da' : '#8fd46a'; x.fillRect(0, 0, S, S);
    // round the picture of a part lies the painted world, in the same size
    if (A && !A.room && this.pic) { const kx = s * 10 / (PX(me.x + 5) - PX(me.x - 5)), kz = s * 10 / (PZ(me.z + 5) - PZ(me.z - 5)); x.drawImage(this.pic, R - PX(me.x) * kx, R - PZ(me.z) * kz, W * kx, H * kz); }
    if (pic) x.drawImage(pic, R + (x0 - mx) * s, R + (z0 - mz) * s, w * s, h * s);
    x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `${22 * dpr}px system-ui`; x.fillStyle = '#000';
    for (const pl of (A ? A.places : this.places)) { const q = spot(pl), a = R + (X(q.x) - mx) * s, b = R + (Z(q.z) - mz) * s; if (Math.hypot(a - R, b - R) < R - 10 * dpr) x.fillText(pl.icon, a, b); }
    const d = this.guide.dest, to = this.guide.leg?.p ?? d?.p;
    if (d && to && (A || !this.here?.room)) { // where to: its picture on the rim
      let a = (X(to.x) - mx) * s, b = (Z(to.z) - mz) * s; const l = Math.hypot(a, b) || 1, m = Math.min(l, R - 20 * dpr); a *= m / l; b *= m / l;
      x.beginPath(); x.arc(R + a, R + b, 16 * dpr, 0, 7); x.fillStyle = '#ffc928'; x.fill(); x.lineWidth = 3 * dpr; x.strokeStyle = '#fff'; x.stroke(); x.font = `${18 * dpr}px system-ui`; x.fillStyle = '#000'; x.fillText(d.icon, R + a, R + b + dpr);
    }
    if (A ? !A.room : !this.here?.room) for (const f of this.mates) { // the friend: their colour and letter, on the rim when they are far
      const q = f.place.p; let a = (X(q.x) - mx) * s, b = (Z(q.z) - mz) * s; const l = Math.hypot(a, b) || 1, m = Math.min(l, R - 16 * dpr); a *= m / l; b *= m / l;
      x.beginPath(); x.arc(R + a, R + b, 12 * dpr, 0, 7); x.fillStyle = f.color; x.fill(); x.lineWidth = 3 * dpr; x.strokeStyle = '#fff'; x.stroke(); x.font = `700 ${14 * dpr}px Fredoka,system-ui`; x.fillStyle = '#fff'; x.fillText(f.letter, R + a, R + b + dpr);
    }
    x.translate(R, R); x.rotate(Math.PI - me.f); const z = 11 * dpr; x.beginPath(); x.moveTo(0, -z); x.lineTo(z * 0.75, z * 0.8); x.lineTo(0, z * 0.4); x.lineTo(-z * 0.75, z * 0.8); x.closePath(); x.lineJoin = 'round'; x.lineWidth = 4 * dpr; x.strokeStyle = '#fff'; x.stroke(); x.fillStyle = '#ff4fa3'; x.fill();
    x.restore(); x.beginPath(); x.arc(R, R, R - 3 * dpr, 0, 7); x.lineWidth = 5 * dpr; x.strokeStyle = '#fffbef'; x.stroke();
  }
}
