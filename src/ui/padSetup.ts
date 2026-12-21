import type { Input, PadMap } from '../engine/input';

// PS3-style pads often report buttons in an unusual order, so the child presses
// each button once. Shown the first time a pad connects, and again with G.

const STEPS: { key: keyof PadMap; label: string; say: string; icon: string }[] = [
  { key: 'jump', label: 'JUMP', say: 'Press the button you want for jump', icon: '⬆️' },
  { key: 'action', label: 'ACTION', say: 'Press the button you want for action. Talk, use and pick up', icon: '✋' },
  { key: 'help', label: 'HELP', say: 'Press the button you want for help', icon: '❓' },
  { key: 'pause', label: 'PAUSE', say: 'Press the button you want for pause', icon: '⏸️' },
];
const DONE_KEY = 'mw.padsetup.done';

function speak(text: string) {
  if (!('speechSynthesis' in window)) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.rate = 0.95;
  speechSynthesis.speak(u);
}

export class PadSetup {
  active = false;
  private el: HTMLDivElement;
  private step = 0;
  private map: Partial<PadMap> = {};
  private held: boolean[] = [];

  constructor(private input: Input) {
    this.el = document.createElement('div');
    this.el.style.cssText = 'position:fixed;inset:0;display:none;align-items:center;justify-content:center;flex-direction:column;background:#0b1020cc;color:#fff;font:700 42px system-ui;text-align:center;gap:24px;z-index:10';
    document.body.appendChild(this.el);
    addEventListener('gamepadconnected', () => { if (!localStorage.getItem(DONE_KEY)) this.open(); });
    addEventListener('keydown', (e) => {
      if (e.code === 'KeyG') this.open();
      if (e.code === 'Escape' && this.active) this.close(false);
    });
  }

  open() {
    this.active = true; this.step = 0; this.map = {};
    const pad = this.pad();
    this.held = pad ? pad.buttons.map((b) => b.pressed) : [];
    this.el.style.display = 'flex';
    this.render();
  }

  private close(save: boolean) {
    if (save) {
      this.input.savePadMap({ ...this.input.padMap, ...this.map } as PadMap);
      localStorage.setItem(DONE_KEY, '1');
      speak('All set!');
    }
    this.active = false;
    this.el.style.display = 'none';
  }

  private pad() { return navigator.getGamepads?.().find((g) => g && g.connected) ?? null; }

  private render() {
    const s = STEPS[this.step];
    const used = Object.keys(this.map).length;
    this.el.innerHTML = '';
    const icon = document.createElement('div'); icon.style.fontSize = '120px'; icon.textContent = s.icon;
    const title = document.createElement('div'); title.textContent = `Press a button for ${s.label}`;
    const sub = document.createElement('div'); sub.style.cssText = 'font-size:22px;opacity:.7;font-weight:500';
    sub.textContent = `${used + 1} of ${STEPS.length} · Esc to skip`;
    this.el.append(icon, title, sub);
    speak(s.say);
  }

  /** Call every frame while active. */
  update() {
    if (!this.active) return;
    const pad = this.pad();
    if (!pad) return;
    pad.buttons.forEach((b, i) => {
      const was = this.held[i];
      this.held[i] = b.pressed;
      if (!b.pressed || was || !this.active) return;
      if (Object.values(this.map).includes(i)) return; // already used for another action
      this.map[STEPS[this.step].key] = i;
      this.step++;
      if (this.step >= STEPS.length) this.close(true);
      else this.render();
    });
  }
}
