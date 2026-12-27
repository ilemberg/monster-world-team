// What the host of a game shares, played back a moment later, so it is smooth although it comes 12 times a second.
// The host stamps every state with its own clock (`t`, ms); `at()` gives the two states around the moment that is
// shown now, and how far it is from the one to the other.
export class Feed<S extends { t: number }> {
  private list: S[] = []; private lag = Infinity; private wait = 0.13; private gap = 83;
  clear() { this.list.length = 0; this.lag = Infinity; }
  add(s: S) {
    const l = this.list, o = l[l.length - 1]; if (o && s.t <= o.t) { if (o.t - s.t < 3000) return; this.clear(); } // (another host has another clock)
    if (o && s.t - o.t > 3000) this.clear(); else if (o) this.gap += (s.t - o.t - this.gap) * 0.1; l.push(s); if (l.length > 16) l.shift();
    const d = performance.now() - s.t; this.lag = d < this.lag || d > this.lag + 4000 ? d : this.lag + (d - this.lag) * 0.004; this.wait += (Math.min(0.7, 0.045 + this.gap / 1000) - this.wait) * 0.1;
  }
  get last(): S | null { return this.list[this.list.length - 1] ?? null; }
  at(): { a: S; b: S; k: number } | null {
    const l = this.list; if (!l.length) return null; const t = performance.now() - this.lag - this.wait * 1000; while (l.length > 2 && l[1].t <= t) l.shift();
    const a = l[0], b = l[1] ?? a; return { a, b, k: b === a ? 0 : Math.max(0, Math.min(1.25, (t - a.t) / Math.max(1, b.t - a.t))) };
  }
}
/** a number short enough to send */ export const r2 = (n: number) => Math.round(n * 100) / 100;
/** an angle on the way from one to the other, the short way round */
export const swing = (a: number, b: number, k: number) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;
