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
#fade { position: fixed; inset: 0; background: #0b1020; opacity: 0; pointer-events: none; transition: opacity .25s; }
#where { position: fixed; top: 18px; left: 50%; transform: translateX(-50%); font: 700 30px Fredoka, system-ui, sans-serif; color: #fff;
  text-shadow: 0 3px 0 #0006; pointer-events: none; opacity: 0; transition: opacity .4s; letter-spacing: 1px; }
#more { position: fixed; left: 16px; bottom: 16px; z-index: 12; width: 44px; height: 44px; border-radius: 50%; border: 0; padding: 0; background: #fffbefcc; color: #23305a; font: 700 22px Fredoka, system-ui, sans-serif; box-shadow: 0 3px 0 #0003; cursor: pointer; }
#more:hover { background: #fffbef; }
#help { position: fixed; left: 16px; bottom: 72px; z-index: 12; display: none; max-height: 70vh; overflow: auto; background: #fffbef; color: #23305a; border-radius: 20px; padding: 14px 20px; box-shadow: 0 6px 0 #0003; font: 500 17px Fredoka, system-ui, sans-serif; }
#help div { display: flex; gap: 14px; padding: 3px 0; } #help b { min-width: 150px; }
#carpanel { position: fixed; bottom: 16px; left: 72px; display: none; gap: 8px; }
#carpanel button { font-size: 22px; background: #fffbef; border: 0; border-radius: 50%; width: 44px; height: 44px; padding: 0; box-shadow: 0 3px 0 #0003; cursor: pointer; }
#carpanel button.on { background: #ffc928; }
`;

export type Tool = { id: number; icon: string; label: string; on?: boolean };

const KEYS = [
  ['Move', 'W A S D or the left stick'], ['Run', 'Shift'], ['Jump', 'Space'], ['Use anything', 'E'], ['Look', 'drag the mouse'], ['Zoom', 'mouse wheel'],
  ['Map', 'Tab, or click the map'], ['Clothes', 'C'], ['Pet', 'P'], ['Help in a game', 'H'], ['Music', 'M'], ['Rain', 'R'], ['Boo the ghost', 'B, Esc says bye'], ['Set up a gamepad', 'G'],
];
const CAR_KEYS = [['Drive', 'W and S'], ['Turn', 'A and D'], ['Fast', 'Shift'], ['Lights', '1'], ['Wipers', '2'], ['Honk', '3 or Space'], ['Bounce', '4'], ['Get out', 'E']];

const PAD = [
  ['Move', 'left stick'], ['Run', 'R2, or push the stick far'], ['Jump', '✕'], ['Use anything', '□'], ['Back, get out', '○'], ['Look', 'right stick'], ['Zoom', 'L1 and R1'],
  ['Map', 'Share or the touchpad'], ['Pet', 'Options or d-pad down'], ['Clothes', 'd-pad up'], ['Boo the ghost', 'd-pad left'], ['Music', 'd-pad right'], ['Help in a game', '△'], ['Rain', 'press the right stick'],
];
const CAR_PAD = [['Go', 'R2'], ['Brake, go back', 'L2'], ['Turn', 'left stick'], ['Honk', '✕ or d-pad left'], ['Lights', 'd-pad up'], ['Wipers', 'd-pad down'], ['Bounce', 'd-pad right'], ['Get out', '○ or □']];

export class Hud {
  private use: HTMLDivElement;
  private fadeEl: HTMLDivElement;
  private where: HTMLDivElement;
  private panel: HTMLDivElement;
  private help: HTMLDivElement;
  private more: HTMLButtonElement;
  /** the help card and the car's buttons are tucked away until the ? button is clicked */
  private opened = false;
  private driving = false;
  private whereT = 0;
  private lastKey = '';
  private panelHtml = '';
  private v = new THREE.Vector3();

  constructor(private input: Input) {
    const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    const mk = (id: string) => { const d = document.createElement('div'); d.id = id; document.body.appendChild(d); return d; };
    this.use = mk('use'); this.fadeEl = mk('fade'); this.where = mk('where'); this.panel = mk('carpanel'); this.help = mk('help');
    this.more = document.createElement('button'); this.more.id = 'more'; this.more.textContent = '?'; this.more.setAttribute('aria-label', 'Show the buttons'); document.body.appendChild(this.more);
    this.more.addEventListener('click', () => { this.more.blur(); this.setOpen(!this.opened); });
    addEventListener('keydown', (e) => { if (e.code === 'Escape') this.setOpen(false); });
  }

  /** Show the label over a world point, or hide it with null. */
  prompt(at: THREE.Vector3 | null, verb = '', camera?: THREE.Camera) {
    if (!at || !camera) { this.use.style.display = 'none'; this.lastKey = ''; return; }
    const v = this.v.copy(at).project(camera);
    if (v.z > 1) { this.use.style.display = 'none'; return; }
    this.use.style.display = 'flex';
    this.use.style.left = `${(v.x * 0.5 + 0.5) * innerWidth}px`;
    this.use.style.top = `${(-v.y * 0.5 + 0.5) * innerHeight}px`;
    const pad = this.input.usingPad;
    const key = verb + '|' + pad;
    if (key !== this.lastKey) {
      this.lastKey = key;
      this.use.innerHTML = `<span class="k${pad ? ' pad' : ''}">${pad ? this.input.useSign : 'E'}</span>${verb}`;
    }
  }

  private setOpen(on: boolean) {
    this.opened = on;
    this.help.style.display = on ? 'block' : 'none';
    this.panel.style.display = on && this.driving ? 'flex' : 'none';
    if (on) this.help.innerHTML = (this.input.usingPad ? (this.driving ? CAR_PAD : PAD) : this.driving ? CAR_KEYS : KEYS).map(([k, t]) => `<div><b>${k}</b><span>${t}</span></div>`).join('');
  }

  /** Hide the ? button (and close it) while a game or a screen is up. */
  set hidden(h: boolean) { const d = h ? 'none' : 'block'; if (this.more.style.display === d) return; this.more.style.display = d; if (h) this.setOpen(false); }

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
    if (!!tools !== this.driving) { this.driving = !!tools; this.setOpen(false); this.panelHtml = ''; }
    if (!tools) return;
    const html = tools.map((t) => `<button data-id="${t.id}" aria-label="${t.label}" class="${t.on ? 'on' : ''}">${t.icon}</button>`).join('');
    if (this.panelHtml !== html) {
      this.panelHtml = html; this.panel.innerHTML = html;
      this.panel.querySelectorAll('button').forEach((b) => b.addEventListener('pointerdown', (e) => { e.preventDefault(); this.input.press(Number((b as HTMLElement).dataset.id)); }));
    }
  }
}
