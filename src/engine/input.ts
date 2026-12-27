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
  /** the pad's ○ (B): close what's open, or get out of what you're in */
  back: boolean;
  /** held down: Shift, Space or ✕ (R1 too while driving): turbo in a car */
  turbo: boolean;
  /** Shift or R2 held down: turbo on a skateboard, skates, a snowboard (Space jumps there) */
  boost: boolean;
  /** Space or ✕ held down (rise in a flying car) */
  hold: boolean;
  /** held down: F or △ breathes fire while riding a dragon */
  fire: boolean;
  /** pressed this frame: wings out or in (F, or △ in a car) */
  wings: boolean;
  /** start or stop the rain (press the right stick) */
  rain: boolean;
  /** open or close the world map: Tab, or Create (Share on a PS4 pad) / the touchpad */
  map: boolean;
  /** pressed this frame: hold up the binoculars or put them away (Z, or L2 on foot) */
  scope: boolean;
  /** car buttons 1-4 (keys 1-4, d-pad, or a click on the panel); 0 when none */
  tool: number;
  /** pressed this frame: start the next mission, or be led to this one (N, or the d-pad's left) */
  mission: boolean;
  /** camera: turn (radians this frame) and zoom steps (>0 out), from mouse drag, wheel or the right stick */
  lookX: number;
  lookY: number;
  zoom: number;
}

// Pads the browser knows (PS4, PS5, Xbox) all work the same with no setup:
// ✕ jump and choose · □ use · △ hint · ○ back · Options pet care · Create or touchpad map ·
// L1 R1 zoom · R2 run, or gas in a car · L2 binoculars, or the brake in a car · right stick looks, pressed in: rain ·
// d-pad: clothes, backpack, mission, music (in a car: lights, wipers, mission, bounce; the left stick pressed in honks).
// In a car ✕ or R1 is turbo and △ puts a flying car's wings out.
// Unknown pads (many PS3 ones) number their buttons differently, so the setup screen (G)
// asks for each button once and remembers it for that pad.
export interface PadMap { action: number; jump: number; help: number; pause: number }
const DEFAULT_PAD: PadMap = { action: 2, jump: 0, help: 3, pause: 9 };
const PAD_KEY = 'mw.pad.';
const SONY = /054c|dualshock|dualsense|wireless controller|playstation/i;

type Raw = { id: string; b: boolean[]; v: number[]; ax: number[]; known: boolean; sony: boolean };
/** Any pad as the standard layout: buttons 0-17 and four stick axes. */
function normal(g: Gamepad): Raw {
  const b = g.buttons.map((q) => q.pressed || q.value > 0.4), v = g.buttons.map((q) => q.value), ax = [...g.axes], sony = SONY.test(g.id);
  if (g.mapping === 'standard' || !sony || g.buttons.length < 13) return { id: g.id, b, v, ax: ax.slice(0, 4), known: g.mapping === 'standard', sony };
  // a PS4 or PS5 pad the browser passes on raw: □ ✕ ○ △ first, right stick on axes 2 and 5, d-pad as one dial on axis 9
  const o = [1, 2, 0, 3, 4, 5, 6, 7, 8, 9, 10, 11], h = ax[9] ?? 2, dial = Math.round((h + 1) * 3.5), dp = h > 1.1 ? [] : [[7, 0, 1], [3, 4, 5], [5, 6, 7], [1, 2, 3]].map((d) => d.includes(dial));
  const bb = o.map((i) => !!b[i]), vv = o.map((i) => v[i] ?? 0);
  for (let i = 0; i < 4; i++) { bb.push(!!dp[i]); vv.push(dp[i] ? 1 : 0); }
  bb.push(!!b[12], !!b[13]); vv.push(0, 0);
  return { id: g.id, b: bb, v: vv, ax: [ax[0] ?? 0, ax[1] ?? 0, ax[2] ?? 0, ax[5] ?? 0], known: true, sony };
}
/** The pad being played on: of several (some PCs list ghosts), the one last touched. */
let lastPad = -1;
/** Two children on one computer (net/desk.ts): `own` = the number of this child's controller, -1 = plays with the keys, null = any. `rest` = it is just being asked whose is whose. */
export const pads = { own: null as number | null, rest: false };
export function readPad(): Raw | null {
  const list = [...(navigator.getGamepads?.() ?? [])].filter((g): g is Gamepad => !!g && g.connected);
  if (!list.length || pads.rest) return null;
  if (pads.own != null) { const g = list.find((q) => q.index === pads.own); return g ? normal(g) : null; }
  const busy = list.find((g) => g.buttons.some((q) => q.pressed)); if (busy) lastPad = busy.index;
  return normal(list.find((g) => g.index === lastPad) ?? list.find((g) => g.mapping === 'standard') ?? list[0]);
}

export class Input {
  private keys = new Set<string>();
  private pressed = new Set<string>();
  private prevPad: boolean[] = [];
  private rest: number[] = [];
  private queued = 0;
  private dragX = 0;
  private dragY = 0;
  private wheel = 0;
  private dragging = false;
  /** what the child last touched, so prompts can show the right button */
  usingPad = false;
  padMap: PadMap = { ...DEFAULT_PAD };
  private padId = '';
  /** a pad with the usual layout: ✕ (A) chooses in menus */
  usualPad = true;
  /** a PlayStation pad */ sony = true;
  /** true in a car, a boat or a plane on the runway: R2 and L2 are the pedals */
  pedals = false;

  constructor() {
    addEventListener('keydown', (e) => {
      if (!e.repeat) this.pressed.add(e.code);
      this.keys.add(e.code);
      if (['Tab', 'Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
    });
    addEventListener('keyup', (e) => this.keys.delete(e.code));
    addEventListener('blur', () => { this.keys.clear(); this.dragging = false; });
    // mouse: hold any button on the game and drag to look around, wheel to zoom
    addEventListener('pointerdown', (e) => { if ((e.target as HTMLElement).tagName === 'CANVAS') { this.dragging = true; this.usingPad = false; } });
    addEventListener('pointerup', () => { this.dragging = false; });
    addEventListener('pointermove', (e) => { if (this.dragging) { this.dragX += e.movementX; this.dragY += e.movementY; } });
    addEventListener('wheel', (e) => { this.wheel += Math.sign(e.deltaY); }, { passive: true });
    addEventListener('contextmenu', (e) => e.preventDefault());
  }

  savePadMap(m: PadMap) {
    this.padMap = m; this.usualPad = false;
    localStorage.setItem(PAD_KEY + this.padId, JSON.stringify(m));
  }
  /** What to draw on the "use" label: the pad's own button sign. */
  get useSign() { return !this.usualPad ? '●' : this.sony ? '□' : 'X'; }

  /** A click on an on-screen button counts as that button. */
  press(tool: number) { this.queued = tool; }

  private lastRead = performance.now();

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
    let map = this.p('Tab');
    let tool = this.p('Digit1', 'Numpad1') ? 1 : this.p('Digit2', 'Numpad2') ? 2 : this.p('Digit3', 'Numpad3') ? 3 : this.p('Digit4', 'Numpad4') ? 4 : this.queued;
    let mission = this.p('KeyN');
    if (this.pressed.size) this.usingPad = false;
    const wingsKey = this.p('KeyF'); let scope = this.p('KeyZ');
    this.pressed.clear(); this.queued = 0;
    let lookX = this.dragX * 0.006, lookY = this.dragY * 0.005, zoom = this.wheel;
    this.dragX = this.dragY = this.wheel = 0;
    const dt = Math.min(0.1, (performance.now() - this.lastRead) / 1000); this.lastRead = performance.now();

    let back = false, rain = false, wings = wingsKey, hold = this.k('Space'), turbo = this.k('ShiftLeft', 'ShiftRight', 'Space');
    let boost = this.k('ShiftLeft', 'ShiftRight'), fire = this.k('KeyF');
    const pad = readPad();
    if (pad) {
      if (pad.id !== this.padId) {
        this.padId = pad.id; this.rest = []; this.prevPad = pad.b.slice(); this.sony = pad.sony;
        const saved = localStorage.getItem(PAD_KEY + pad.id);
        this.usualPad = !saved; this.padMap = { ...DEFAULT_PAD, ...(saved ? JSON.parse(saved) : {}) };
      }
      const dz = (v: number) => (Math.abs(v) < 0.18 ? 0 : v);
      // a stick that rests a little off centre must never block the keyboard: the keys win while held,
      // and the stick only counts once it is pushed well past its resting spot
      const rest = (a: number, v: number) => { const r = this.rest[a] ?? 0; if (Math.abs(v) < 0.35) this.rest[a] = r + (v - r) * 0.02; return Math.abs(v - (this.rest[a] ?? 0)) < 0.22 ? 0 : v; };
      const sx = dz(rest(0, pad.ax[0] ?? 0)); let sy = dz(-rest(1, pad.ax[1] ?? 0));
      const btn = (i: number) => !!pad.b[i], edge = (i: number) => btn(i) && !this.prevPad[i];
      const l2 = pad.v[6] ?? 0, r2 = pad.v[7] ?? 0;
      if (this.pedals && r2 - l2 && Math.max(r2, l2) > 0.08) sy = r2 - l2;
      if ((sx || sy) && !x && !y) { x = sx; y = sy; run = run || Math.hypot(sx, sy) > 0.92; }
      if (!this.pedals && r2 > 0.4) run = boost = turbo = true;
      jump ||= edge(this.padMap.jump);
      action ||= edge(this.padMap.action);
      help ||= edge(this.padMap.help);
      pause ||= edge(this.padMap.pause);
      if (this.usualPad) back = edge(1);
      map ||= edge(8) || edge(17);
      rain = edge(11); if (!this.pedals && edge(6)) scope = true;
      // d-pad: up, down, left, right
      if (!tool) tool = edge(12) ? 1 : edge(13) ? 2 : edge(14) ? 3 : edge(15) ? 4 : 0;
      if (edge(14)) mission = true; else if (this.pedals && edge(10)) tool = 3; // left is the mission, also in a car; there the horn is a push on the left stick
      // right stick turns the camera, shoulder buttons zoom
      const rx = dz(rest(2, pad.ax[2] ?? 0)), ry = dz(rest(3, pad.ax[3] ?? 0));
      lookX += rx * 2.6 * dt; lookY += ry * 1.6 * dt;
      if (btn(4)) zoom -= 4 * dt; if (btn(5) && !this.pedals) zoom += 4 * dt;
      if ((sx || sy) && x === sx && y === sy || rx || ry || pad.b.some(Boolean)) this.usingPad = true;
      if (btn(this.padMap.jump)) hold = turbo = true;
      if (this.pedals && btn(5)) turbo = true;
      if (btn(this.padMap.help)) fire = true;
      if (this.pedals && edge(this.padMap.help)) { wings = true; help = false; }
      this.prevPad = pad.b.slice();
    }
    const len = Math.hypot(x, y);
    if (len > 1) { x /= len; y /= len; }
    return { moveX: x, moveY: y, run, jump, action, help, pause, back, rain, turbo, boost, hold, fire, wings, scope, map, tool, mission, lookX, lookY, zoom };
  }
}
