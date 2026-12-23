// What is on the screen during a race: the place, the laps and the turbo bolts in one small corner, and
// the card of a question gate, whose three colours are the three doors on the road.
const css = `
#mw-race { position: fixed; right: 20px; bottom: 18px; z-index: 11; pointer-events: none; display: none; flex-direction: column; align-items: flex-end; gap: 6px; font: 700 26px Fredoka, system-ui, sans-serif; color: #fff; }
#mw-race .pl { font-size: 92px; line-height: .9; color: #ffd23f; -webkit-text-stroke: 9px #23305a; paint-order: stroke fill; } #mw-race .pl small { font-size: 40px; }
#mw-race .laps { display: flex; gap: 7px; margin-bottom: 8px; justify-content: flex-end; } #mw-race .laps i { width: 26px; height: 14px; border-radius: 8px; background: #0006; box-shadow: inset 0 0 0 3px #fff; } #mw-race .laps i b { display: block; height: 100%; border-radius: 8px; background: #7af07a; }
#mw-race .tb { display: flex; gap: 5px; } #mw-race .tb i { width: 34px; height: 34px; border-radius: 50%; background: #0005; display: grid; place-items: center; font: 20px system-ui; filter: grayscale(1); opacity: .5; } #mw-race .tb i.on { background: #ff7a1f; box-shadow: 0 0 14px #ffb03c, inset 0 0 0 3px #fff; filter: none; opacity: 1; }
#mw-gate { position: fixed; left: 50%; top: 14px; transform: translateX(-50%); z-index: 12; display: none; width: min(900px, 70vw); font-family: Fredoka, system-ui, sans-serif; text-align: center; color: #23305a; pointer-events: none; }
#mw-gate .q { background: #fffbef; border-radius: 24px; padding: 10px 22px; box-shadow: 0 5px 0 #0003; font-weight: 700; font-size: 38px; line-height: 1.15; display: inline-block; } #mw-gate .q .pic { font-size: 54px; margin-right: 12px; vertical-align: middle; } #mw-gate .q b { color: #d6336c; } #mw-gate .q b.hl { color: #d6336c; }
#mw-gate .a { display: grid; grid-template-columns: repeat(3, 1fr); gap: 14px; margin-top: 10px; } #mw-gate .a div { border-radius: 20px; padding: 6px 8px; font-weight: 700; font-size: 40px; line-height: 1.15; color: #fff; text-shadow: 0 2px 0 #0004; box-shadow: 0 5px 0 #0003; transition: transform .12s; opacity: .82; min-height: 58px; display: grid; place-items: center; } #mw-gate .a div.long { font-size: 27px; } #mw-gate .a div.pic { font-size: 52px; }
#mw-gate .a div.on { transform: scale(1.12); opacity: 1; box-shadow: 0 0 0 5px #fff, 0 6px 0 5px #0003; } #mw-gate .a div.no { opacity: .25; } #mw-gate .t { height: 8px; border-radius: 6px; background: #0004; margin: 10px auto 0; width: 46%; overflow: hidden; } #mw-gate .t i { display: block; height: 100%; background: #fff; }
@media (max-width: 1500px) { body.racing #how { bottom: 150px; } }
`;
export const DOOR_COLORS = ['#e8434f', '#e0a010', '#2f7fe0'];
export interface GateAnswer { label: string; pic?: string }
const ORD = ['', 'st', 'nd', 'rd', 'th', 'th', 'th'];
export const place = (n: number) => `${n}${ORD[n]}`;

export class RaceUi {
  private el: HTMLDivElement; private gate: HTMLDivElement; private was = '';
  constructor() {
    const st = document.createElement('style'); st.textContent = css; document.head.append(st); this.el = document.createElement('div'); this.el.id = 'mw-race'; this.gate = document.createElement('div'); this.gate.id = 'mw-gate'; document.body.append(this.el, this.gate);
  }
  /** `n` 0 = no places (just driving), `lap` counts from 0 with its part done, `turbo` below 0 = no bolts */
  show(n: number, lap: number, laps: number, turbo: number) {
    const key = `${n} ${Math.floor(lap * 20)} ${laps} ${turbo}`; if (key === this.was) return; this.was = key; this.el.style.display = 'flex'; document.body.classList.add('racing');
    this.el.innerHTML = `<div>${laps ? `<div class="laps">${Array.from({ length: laps }, (_, i) => `<i${laps < 2 ? ' style="width:112px"' : ''}><b style="width:${Math.round(Math.max(0, Math.min(1, lap - i)) * 100)}%"></b></i>`).join('')}</div>` : ''}${turbo < 0 ? '' : `<div class="tb">${[0, 1, 2].map((i) => `<i class="${i < turbo ? 'on' : ''}">⚡</i>`).join('')}</div>`}</div>${n ? `<div class="pl">${n}<small>${ORD[n]}</small></div>` : ''}`;
  }
  hide() { this.was = ''; this.el.style.display = 'none'; document.body.classList.remove('racing'); this.close(); }
  ask(prompt: string, picture: string | undefined, a: GateAnswer[]) {
    const g = this.gate; g.style.display = 'block'; g.innerHTML = `${prompt || picture ? `<div class="q">${picture ? `<span class="pic">${picture}</span>` : ''}${prompt}</div>` : ''}<div class="a">${a.map((c, i) => `<div class="${c.pic ? 'pic' : c.label.length > 6 ? 'long' : ''}" style="background:${DOOR_COLORS[i]}">${c.pic ?? c.label}</div>`).join('')}</div><div class="t"><i></i></div>`;
  }
  /** which door the car is heading for, and how much time is left (0 to 1) */
  aim(i: number, left: number) { this.gate.querySelectorAll('.a div').forEach((e, k) => e.classList.toggle('on', k === i)); const t = this.gate.querySelector<HTMLElement>('.t i'); if (t) t.style.width = `${Math.round(left * 100)}%`; }
  /** through the gate: only the right answer stays bright for a moment */
  reveal(right: number, secs: number) { this.gate.querySelectorAll('.a div').forEach((e, k) => { e.classList.toggle('no', k !== right); e.classList.toggle('on', k === right); }); const t = this.gate.querySelector<HTMLElement>('.t'); if (t) t.style.display = 'none'; const g = this.gate.innerHTML; setTimeout(() => { if (this.gate.innerHTML === g) this.close(); }, secs * 1000); }
  close() { this.gate.style.display = 'none'; this.gate.innerHTML = ''; }
}
