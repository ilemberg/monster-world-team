// Keeps the picture as sharp as this computer can. Most slow moments come from the processor (many
// things to draw), and a less sharp picture would not help those at all, so the graphics card is
// timed on its own: only when the card itself is slow does the picture get less sharp, and when it
// has time to spare the picture gets as sharp as the screen. The result is kept for the next start.
const STEPS = [2, 1.75, 1.5, 1.25, 1, 0.85, 0.7, 0.58], MOST = 3840 * 2160, KEY = 'mw.sharp';
/** milliseconds of the graphics card for one frame: above SLOW it is too much, a sharper picture has to stay under EASY */
const SLOW = 13, EASY = 9;
type Timer = { TIME_ELAPSED_EXT: number; GPU_DISJOINT_EXT: number };

export class Quality {
  private now: number; private t = 0; private all: number[] = []; private card: number[] = [];
  private good = 0; private slow = 0; private raised = 0; private wait = 0; private times = 0;
  /** without a timer: was it worth it? the sharpness and the speed before */ private trial: { from: number; fps: number } | null = null;
  private ext: Timer | null = null; private open: WebGLQuery | null = null; private asked = false; private n = 0;
  constructor(private apply: (ratio: number) => void, private gl?: WebGL2RenderingContext) {
    this.ext = gl?.getExtension('EXT_disjoint_timer_query_webgl2') ?? null;
    let kept = 0; try { kept = +(localStorage.getItem(KEY) ?? 0); } catch { /* no storage */ }
    this.now = Math.min(this.most, kept >= 0.58 && kept <= 2 ? kept : 1.25); apply(this.now);
  }
  /** 2 = another game runs on the same computer: each may have half of the graphics card */ share = 1;
  get ratio() { return this.now; }
  /** the sharpest that makes sense: the screen itself, and never more than a 4K picture */
  private get most() { return Math.max(0.58, Math.min(2, devicePixelRatio || 1, Math.sqrt(MOST / Math.max(1, innerWidth * innerHeight)))); }
  private set(r: number) {
    r = Math.min(this.most, r); if (Math.abs(r - this.now) < 0.01) return; this.now = r; this.card.length = 0; this.good = this.slow = 0; this.apply(r);
    try { localStorage.setItem(KEY, r.toFixed(3)); } catch { /* no storage */ }
  }
  private get lower() { return STEPS.find((s) => s < this.now - 0.02) ?? this.now; }

  /** put round the drawing of a frame: every tenth one is timed, and its answer comes some frames later */
  begin() {
    const gl = this.gl, x = this.ext; if (!gl || !x) return;
    if (this.asked) { if (gl.getQueryParameter(this.open!, gl.QUERY_RESULT_AVAILABLE)) { if (!gl.getParameter(x.GPU_DISJOINT_EXT)) { this.card.push(gl.getQueryParameter(this.open!, gl.QUERY_RESULT) / 1e6); if (this.card.length > 15) this.card.shift(); } this.asked = false; } }
    else if (++this.n % 11 === 0) { this.open ??= gl.createQuery(); if (this.open) { gl.beginQuery(x.TIME_ELAPSED_EXT, this.open); this.timing = true; } } // odd, so that both kinds of frames (mirror, shadows) get their turn
  }
  private timing = false;
  end() { if (!this.timing) return; this.timing = false; this.asked = true; this.gl!.endQuery(this.ext!.TIME_ELAPSED_EXT); }
  /** the card's usual time for one frame, or null while nobody knows */
  get ms() { if (this.card.length < 6) return null; const a = [...this.card].sort((p, q) => p - q); return a[a.length >> 1]; }

  /** once per drawn frame, with the real time it took */
  frame(ms: number) {
    if (ms > 400 || document.hidden) { this.t = 0; this.all.length = 0; return; } // loading, or the tab was away
    this.t += ms; this.all.push(ms); this.wait = Math.max(0, this.wait - ms);
    if (this.t < 1500 || this.all.length < 12) return;
    // one slow moment is no reason to draw less sharply: the slowest tenth of the frames does not count
    this.all.sort((a, b) => a - b); const few = this.all.slice(0, Math.ceil(this.all.length * 0.9)), fps = (few.length * 1000) / few.reduce((a, b) => a + b, 0); this.t = 0; this.all.length = 0;
    if (this.now > this.most + 0.01) return this.set(this.most); // the window grew
    const card = this.ms;
    if (this.ext && this.n > 400 && card != null) {
      if (fps < 52 && card > SLOW / this.share) { this.good = 0; if (++this.slow >= 2) { this.set(this.lower); this.wait = 60000 * ++this.times; } }
      else { this.slow = 0; if (this.now < this.most - 0.01 && !this.wait && card * 1.1 < EASY / this.share) { if (++this.good >= 3) this.set(Math.max(this.now, this.now * Math.sqrt(EASY / this.share / card / 1.1))); } else this.good = 0; }
      return;
    }
    if (this.ext && this.n < 1500) return; // the first answers of the timer are on their way
    // no timer in this browser: try it, and take it back when it did not help
    if (this.trial) { const { from, fps: was } = this.trial; this.trial = null; if (fps < was * 1.06) { this.set(from); this.wait = 120000 * ++this.times; } return; }
    if (fps < 50 && !this.wait) { const l = this.lower; if (l < this.now) { this.trial = { from: this.now, fps }; this.set(l); } }
    else if (fps > 58 && this.now < this.most - 0.01 && this.raised < 3 && !this.wait) { if (++this.good > 8) { this.raised++; this.set(Math.min(this.most, [...STEPS].reverse().find((s) => s > this.now + 0.02) ?? this.most)); } }
    else if (fps < 57) this.good = 0;
  }
}
