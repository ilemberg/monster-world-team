// On-screen bits for using things: the floating "press E" label over the nearest
// thing you can use, the black fade through doors, and the car's button panel.
import * as THREE from 'three';
import type { Input } from '../engine/input';

const css = `
#use { position: fixed; left: 0; top: 0; transform: translate(-50%, -100%); pointer-events: none; display: none;
  font: 600 22px Fredoka, system-ui, sans-serif; color: #23305a; background: #fffbef; border-radius: 18px; padding: 6px 14px 6px 8px;
  box-shadow: 0 4px 0 #0003, 0 0 0 3px #ffc928; white-space: nowrap; align-items: center; gap: 8px; }
#use .k { display: inline-grid; place-items: center; min-width: 30px; height: 30px; border-radius: 50%; background: #23305a; color: #fff; font-size: 17px; }
#use .k.pad { background: #ff5d73; }
#use .n { font-weight: 500; font-size: 16px; color: #6b6f86; }
#fade { position: fixed; inset: 0; background: #0b1020; opacity: 0; pointer-events: none; transition: opacity .25s; }
#where { position: fixed; top: 18px; left: 50%; transform: translateX(-50%); font: 700 30px Fredoka, system-ui, sans-serif; color: #fff;
  text-shadow: 0 3px 0 #0006; pointer-events: none; opacity: 0; transition: opacity .4s; letter-spacing: 1px; }
#carpanel { position: fixed; bottom: 22px; left: 50%; transform: translateX(-50%); display: none; gap: 12px; }
#carpanel button { font: 600 18px Fredoka, system-ui, sans-serif; color: #23305a; background: #fffbef; border: 0; border-radius: 16px; padding: 10px 16px;
  box-shadow: 0 4px 0 #0003; cursor: pointer; display: flex; align-items: center; gap: 8px; }
#carpanel button.on { background: #ffc928; }
#carpanel button:active { transform: translateY(2px); box-shadow: 0 2px 0 #0003; }
#carpanel .k { display: inline-grid; place-items: center; width: 26px; height: 26px; border-radius: 50%; background: #23305a; color: #fff; font-size: 14px; }
#carhint { position: fixed; bottom: 84px; left: 50%; transform: translateX(-50%); display: none; font: 500 16px Fredoka, system-ui, sans-serif; color: #fff; text-shadow: 0 1px 2px #000; }
`;

export type Tool = { id: number; icon: string; label: string; on?: boolean };

export class Hud {
  private use: HTMLDivElement;
  private fadeEl: HTMLDivElement;
  private where: HTMLDivElement;
  private panel: HTMLDivElement;
  private hint: HTMLDivElement;
  private whereT = 0;
  private lastKey = '';
  private panelHtml = '';
  private v = new THREE.Vector3();

  constructor(private input: Input) {
    const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    const mk = (id: string) => { const d = document.createElement('div'); d.id = id; document.body.appendChild(d); return d; };
    this.use = mk('use'); this.fadeEl = mk('fade'); this.where = mk('where'); this.panel = mk('carpanel'); this.hint = mk('carhint');
  }

  /** Show the label over a world point, or hide it with null. */
  prompt(at: THREE.Vector3 | null, verb = '', name = '', camera?: THREE.Camera) {
    if (!at || !camera) { this.use.style.display = 'none'; this.lastKey = ''; return; }
    const v = this.v.copy(at).project(camera);
    if (v.z > 1) { this.use.style.display = 'none'; return; }
    this.use.style.display = 'flex';
    this.use.style.left = `${(v.x * 0.5 + 0.5) * innerWidth}px`;
    this.use.style.top = `${(-v.y * 0.5 + 0.5) * innerHeight}px`;
    const pad = this.input.usingPad;
    const key = verb + '|' + name + '|' + pad;
    if (key !== this.lastKey) {
      this.lastKey = key;
      this.use.innerHTML = `<span class="k${pad ? ' pad' : ''}">${pad ? '●' : 'E'}</span>${verb}${name ? ` <span class="n">${name}</span>` : ''}`;
    }
  }

  /** Black screen on or off (it eases over a quarter second). */
  setFade(on: boolean) { this.fadeEl.style.opacity = on ? '1' : '0'; }

  /** Fade to black, run the swap, fade back in. */
  async fade(swap: () => void) {
    this.fadeEl.style.opacity = '1';
    await new Promise((r) => setTimeout(r, 260));
    try { swap(); } catch (e) { console.error('ERR swap', e); }
    await new Promise((r) => setTimeout(r, 60));
    this.fadeEl.style.opacity = '0';
  }

  /** A big title at the top for a moment ("PIE PALACE"). */
  title(text: string) { this.where.textContent = text; this.where.style.opacity = '1'; this.whereT = 2.2; }

  update(dt: number) {
    if (this.whereT > 0) { this.whereT -= dt; if (this.whereT <= 0) this.where.style.opacity = '0'; }
  }

  /** The car's buttons; null hides the panel. */
  carPanel(tools: Tool[] | null) {
    if (!tools) { this.panel.style.display = 'none'; this.hint.style.display = 'none'; this.panelHtml = ''; return; }
    const pad = this.input.usingPad, arrows = ['▲', '▼', '◀', '▶'];
    this.panel.style.display = 'flex';
    this.hint.style.display = 'block';
    this.hint.textContent = pad ? 'Stick: drive · ● get out' : 'W/S: go and back · A/D: turn · Shift: fast · E: get out';
    const html = tools.map((t) => `<button data-id="${t.id}" class="${t.on ? 'on' : ''}"><span class="k">${pad ? arrows[t.id - 1] : t.id}</span>${t.icon} ${t.label}</button>`).join('');
    if (this.panelHtml !== html) {
      this.panelHtml = html; this.panel.innerHTML = html;
      this.panel.querySelectorAll('button').forEach((b) => b.addEventListener('pointerdown', (e) => { e.preventDefault(); this.input.press(Number((b as HTMLElement).dataset.id)); }));
    }
  }
}
