// Watches how fast the game really runs on this computer and draws a little less sharply when
// it can't keep up, so moving around always feels smooth.
const STEPS = [1.25, 1, 0.85, 0.7, 0.58];

export class Quality {
  private i: number;
  private t = 0;
  private all: number[] = [];
  private good = 0;
  private raised = 0;
  constructor(private apply: (ratio: number) => void) {
    // never sharper than the screen itself
    this.i = Math.max(0, STEPS.findIndex((s) => s <= Math.max(0.7, devicePixelRatio)));
    apply(this.ratio);
  }
  get ratio() { return Math.min(STEPS[this.i], Math.max(0.58, devicePixelRatio)); }
  /** once per drawn frame, with the real time it took */
  frame(ms: number) {
    if (ms > 400 || document.hidden) { this.t = 0; this.all.length = 0; return; } // loading, or the tab was away
    this.t += ms; this.all.push(ms);
    if (this.t < 1500 || this.all.length < 12) return;
    // one slow moment is no reason to draw less sharply: the slowest tenth of the frames does not count
    this.all.sort((a, b) => a - b); const few = this.all.slice(0, Math.ceil(this.all.length * 0.9)), fps = (few.length * 1000) / few.reduce((a, b) => a + b, 0); this.t = 0; this.all.length = 0;
    if (fps < 50 && this.i < STEPS.length - 1) { this.i++; this.good = 0; this.apply(this.ratio); }
    else if (fps > 58 && this.i > 0 && this.raised < 2) { if (++this.good > 16) { this.good = 0; this.raised++; this.i--; this.apply(this.ratio); } }
    else if (fps < 57) this.good = 0;
  }
}
