import * as THREE from 'three';
import { W, H } from './core.js';

const TITLE = 'MONSTER WORLD'.split('').map(c => (c === ' ' ? ' ' : `<b>${c}</b>`)).join('');

export function makeUI() {
  const root = document.getElementById('ui');
  root.innerHTML = `
  <div id="tint"></div>
  <div id="wm" class="pill">Concept preview · mock-up, not final art</div>
  <div id="track" class="pill"></div>
  <div id="frozen" class="pill">⏸ World frozen · no timer</div>
  <div id="coins" class="pill"><i class="coin"></i><span></span></div>
  <div id="coinpop"></div>
  <div id="pet" class="pill"></div>
  <div id="help">?<small>H</small></div>
  <div id="card"></div>
  <div id="choices"></div>
  <div id="banner"><span></span></div>
  <div id="caption"><span></span></div>
  <div id="title"><h1>${TITLE}</h1><p>A learning adventure · concept preview</p></div>
  <div id="end"><h2>Monster World</h2><p>Working title · concept preview</p>
    <p>Everything shown is a mock-up built from simple shapes in code, with no sound.<br>The real look is chosen in the first build step, the look test.</p>
    <div class="tags"><span>Town square</span><span>Math duels</span><span>Reading duels</span><span>Pets that grow</span><span>Shop and pet care</span><span>Help button</span><span>Rescue mission</span></div></div>`;
  const fixed = ['tint', 'wm', 'track', 'frozen', 'coins', 'coinpop', 'pet', 'help', 'card', 'choices', 'banner', 'caption', 'title', 'end'];
  const els = {}; fixed.forEach(id => (els[id] = document.getElementById(id)));
  const last = {};        // id -> last html
  let want = {};          // id -> {op, html, css}
  const labs = {};        // key -> element
  let labWant = {};
  const v = new THREE.Vector3();

  function put(id, op, html, css) { want[id] = { op, html, css }; }
  const ui = {
    begin() { want = {}; labWant = {}; },
    wm(op) { put('wm', op); },
    track(text, color, op) { put('track', op, text, { background: color }); },
    frozen(op) { put('frozen', op); },
    coins(n, op = 1) { put('coins', op, null, null); want.coins.num = n; },
    coinPop(text, op, dy = 0) { put('coinpop', op, text, { transform: `translateY(${dy}px)` }); },
    pet(stage, op = 1) {
      const names = ['Baby', 'Follower', 'Rideable'];
      put('pet', op, `Pet ${[0, 1, 2].map(i => `<i class="dot ${i <= stage ? 'on' : ''}"></i>`).join('')} ${names[stage]}`);
    },
    help(op, press = 0) { put('help', op, null, { transform: `scale(${1 + press * 0.3})`, boxShadow: press > 0.05 ? `0 0 0 ${Math.round(press * 14)}px rgba(255,210,63,.45), 0 5px 0 rgba(20,30,80,.25)` : '0 5px 0 rgba(20,30,80,.25)' }); },
    card(html, op, dx = 0) { put('card', op, html, { transform: `translate(${dx}px, ${(1 - op) * -16}px)` }); },
    choices(html, op) { put('choices', op, html); },
    banner(text, op) { put('banner', op, null, { transform: `scale(${0.85 + 0.15 * op})` }); want.banner.span = text; },
    caption(text, op) { put('caption', op, null, null); want.caption.span = text; },
    title(op) { put('title', op); },
    end(op) { put('end', op); },
    tint(color, op) { put('tint', op, null, { background: color }); },
    // label anchored to a world position
    lab(key, cls, html, pos, op, o = {}) { labWant[key] = { cls, html, pos: pos.clone(), op, o }; },
    flush(camera) {
      for (const id of fixed) {
        const e = els[id], w = want[id];
        if (!w || w.op <= 0.003) { e.style.opacity = 0; continue; }
        e.style.opacity = Math.min(1, w.op).toFixed(3);
        if (w.html != null && last[id] !== w.html) { e.innerHTML = w.html; last[id] = w.html; }
        if (w.span != null) { const s = e.querySelector('span'); if (s.textContent !== w.span) s.textContent = w.span; }
        if (w.num != null) { const s = e.querySelector('span'); const n = String(w.num); if (s.textContent !== n) s.textContent = n; }
        if (w.css) Object.assign(e.style, w.css);
      }
      for (const key in labs) if (!labWant[key]) labs[key].style.opacity = 0;
      for (const key in labWant) {
        const w = labWant[key];
        let e = labs[key];
        if (!e) { e = labs[key] = document.createElement('div'); root.appendChild(e); }
        if (w.op <= 0.003) { e.style.opacity = 0; continue; }
        v.copy(w.pos).project(camera);
        if (v.z > 1) { e.style.opacity = 0; continue; }
        const x = (v.x * 0.5 + 0.5) * W + (w.o.dx || 0), y = (-v.y * 0.5 + 0.5) * H + (w.o.dy || 0);
        const cls = 'lab ' + w.cls;
        if (e.className !== cls) e.className = cls;
        if (e.dataset.h !== w.html) { e.innerHTML = w.html; e.dataset.h = w.html; }
        e.style.opacity = Math.min(1, w.op).toFixed(3);
        e.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -100%) scale(${w.o.scale || 1})`;
      }
    },
  };
  return ui;
}

// ---------- card builders ----------
const KEYS = ['1', '2', '3', '4', '5', '⌫', '6', '7', '8', '9', '0', '✓'];
export function mathCard({ q, typed = '', key = null, state = null, fb = '' }) {
  const pad = KEYS.map(k => {
    const go = k === '✓';
    const on = (key === k) || (go && key === 'go');
    return `<div class="key ${go ? 'go' : ''} ${on ? 'on' : ''}">${k}</div>`;
  }).join('');
  return `<div class="say">Type the answer</div>
  <div class="q">${q} = <span class="box ${state || ''}">${typed || '&nbsp;'}</span></div>
  <div class="pad">${pad}</div><div class="fb ${state || ''}">${fb}</div>`;
}
export function hintCard() {
  return `<div class="say">8 × 7 means 8 rows of 7</div>
  <div class="dots">${'<i></i>'.repeat(56)}</div>
  <div class="hintq">8 × 7 = 56</div><div class="fb">This one comes back later.</div>`;
}
export function streakCard(n) {
  const rows = ['7 × 7 = 49', '9 × 6 = 54', '8 × 7 = 56'];
  const notes = ['', '', ' &nbsp;← it came back'];
  return `<div class="say">Streak × ${n}</div>` + rows.slice(0, n).map((r, i) => `<div class="hintq" style="color:#17894a">${r} ✓<span style="font-size:20px;color:#4b5a8f">${notes[i]}</span></div>`).join('');
}
export function picCard({ sel = -1, ok = false }) {
  const pics = ['🐱', '🧢', '🛏️'];
  return `<div class="say">🔊 “Read the word. Which picture matches?”</div>
  <div class="word">cat</div>
  <div class="pics">${pics.map((p, i) => `<div class="pic ${sel === i ? (ok ? 'ok' : 'sel') : ''}">${p}</div>`).join('')}</div>
  <div class="fb ${ok ? 'ok' : ''}">${ok ? 'Yes! c-a-t, cat.' : ''}</div>`;
}
export function tileCard({ placed = 0, selTile = -1, ok = false }) {
  const word = ['s', 'u', 'n'], tiles = ['n', 'a', 's', 'u', 't'], order = [2, 3, 0];
  const used = order.slice(0, placed);
  return `<div class="say">🔊 “Build the word.”</div>
  <div class="bigpic">☀️</div>
  <div class="slots">${word.map((c, i) => `<div class="slot ${i < placed ? (ok ? 'ok' : 'full') : ''}">${i < placed ? c : ''}</div>`).join('')}</div>
  <div class="tiles">${tiles.map((c, i) => `<div class="tile ${used.includes(i) ? 'used' : ''} ${selTile === i ? 'sel' : ''}">${c}</div>`).join('')}</div>
  <div class="fb ${ok ? 'ok' : ''}">${ok ? 'Yes! s-u-n, sun.' : ''}</div>`;
}
