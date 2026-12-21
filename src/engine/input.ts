// Every input device feeds the same five actions: move, action, jump, help, pause.
// Run is "move with a far-pushed stick" or Shift on the keyboard.

export interface Actions {
  moveX: number; // -1..1, right is +
  moveY: number; // -1..1, forward is +
  run: boolean;
  jump: boolean; // pressed this frame
  action: boolean; // pressed this frame
  help: boolean; // pressed this frame
  pause: boolean; // pressed this frame
  /** car buttons 1-4 (keys 1-4, d-pad, or a click on the panel); 0 when none */
  tool: number;
}

// Default button indices for a standard-mapped pad. PS3-style pads often differ,
// so these are overridable (the setup screen in slice 0.3 writes them).
export interface PadMap { action: number; jump: number; help: number; pause: number }
const DEFAULT_PAD: PadMap = { action: 0, jump: 2, help: 3, pause: 9 };
const PAD_KEY = 'mw.padmap';

export class Input {
  private keys = new Set<string>();
  private pressed = new Set<string>();
  private prevPad: boolean[] = [];
  private queued = 0;
  /** what the child last touched, so prompts can show the right button */
  usingPad = false;
  padMap: PadMap;

  constructor() {
    const saved = localStorage.getItem(PAD_KEY);
    this.padMap = saved ? { ...DEFAULT_PAD, ...JSON.parse(saved) } : { ...DEFAULT_PAD };
    addEventListener('keydown', (e) => {
      if (!e.repeat) this.pressed.add(e.code);
      this.keys.add(e.code);
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
    });
    addEventListener('keyup', (e) => this.keys.delete(e.code));
    addEventListener('blur', () => this.keys.clear());
  }

  savePadMap(m: PadMap) {
    this.padMap = m;
    localStorage.setItem(PAD_KEY, JSON.stringify(m));
  }

  /** A click on an on-screen button counts as that button. */
  press(tool: number) { this.queued = tool; }

  private k(...codes: string[]) { return codes.some((c) => this.keys.has(c)); }
  private p(...codes: string[]) { return codes.some((c) => this.pressed.has(c)); }

  /** Call once per frame. */
  read(): Actions {
    let x = (this.k('KeyD', 'ArrowRight') ? 1 : 0) - (this.k('KeyA', 'ArrowLeft') ? 1 : 0);
    let y = (this.k('KeyW', 'ArrowUp') ? 1 : 0) - (this.k('KeyS', 'ArrowDown') ? 1 : 0);
    let run = this.k('ShiftLeft', 'ShiftRight');
    let jump = this.p('Space');
    let action = this.p('KeyE', 'Enter');
    let help = this.p('KeyH');
    let pause = this.p('Escape');
    let tool = this.p('Digit1', 'Numpad1') ? 1 : this.p('Digit2', 'Numpad2') ? 2 : this.p('Digit3', 'Numpad3') ? 3 : this.p('Digit4', 'Numpad4') ? 4 : this.queued;
    if (this.pressed.size) this.usingPad = false;
    this.pressed.clear(); this.queued = 0;

    const pad = navigator.getGamepads?.().find((g) => g && g.connected);
    if (pad) {
      const dz = (v: number) => (Math.abs(v) < 0.18 ? 0 : v);
      const sx = dz(pad.axes[0] ?? 0), sy = dz(-(pad.axes[1] ?? 0));
      if (sx || sy) { x = sx; y = sy; run = run || Math.hypot(sx, sy) > 0.92; }
      const btn = (i: number) => !!pad.buttons[i]?.pressed;
      const edge = (i: number) => btn(i) && !this.prevPad[i];
      jump ||= edge(this.padMap.jump);
      action ||= edge(this.padMap.action);
      help ||= edge(this.padMap.help);
      pause ||= edge(this.padMap.pause);
      // d-pad: up, down, left, right on a standard-mapped pad
      if (!tool) tool = edge(12) ? 1 : edge(13) ? 2 : edge(14) ? 3 : edge(15) ? 4 : 0;
      if (sx || sy || pad.buttons.some((b) => b.pressed)) this.usingPad = true;
      this.prevPad = pad.buttons.map((b) => b.pressed);
    }
    const len = Math.hypot(x, y);
    if (len > 1) { x /= len; y /= len; }
    return { moveX: x, moveY: y, run, jump, action, help, pause, tool };
  }
}
