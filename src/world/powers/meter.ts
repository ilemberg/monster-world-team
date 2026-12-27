// The small ring that shows how much magic is left: only there while a power is on or rests, no words.
const css = `#mw-magic { position: fixed; left: 74px; bottom: 14px; z-index: 11; width: 66px; height: 66px; border-radius: 50%; display: none; place-items: center; pointer-events: none; box-shadow: 0 4px 0 #0003; }
#mw-magic i { width: 50px; height: 50px; border-radius: 50%; background: #fffbef; display: grid; place-items: center; font: 30px system-ui; font-style: normal; }
#mw-magic.rest i { opacity: .75; filter: grayscale(.8); } #mw-magic.low { animation: mw-magic .5s infinite alternate; } @keyframes mw-magic { to { transform: scale(1.14); } }`;
export class Meter {
  private el = document.createElement('div'); private pic = document.createElement('i'); private last = '';
  constructor() { const s = document.createElement('style'); s.textContent = css; document.head.append(s); this.el.id = 'mw-magic'; this.el.append(this.pic); document.body.append(this.el); }
  /** `icon` '' = hidden; `k` 0..1 = how full; `low` = nearly used up; `rest` = it comes back */
  show(icon: string, k: number, low: boolean, rest: boolean) {
    const n = Math.round(k * 60), key = icon && `${icon}${n}${low}${rest}`; if (key === this.last) return; this.last = key; this.el.style.display = icon ? 'grid' : 'none'; if (!icon) return;
    this.pic.textContent = icon; this.el.className = low ? 'low' : rest ? 'rest' : ''; this.el.style.background = `conic-gradient(${low ? '#ff5a4d' : rest ? '#9aa6c4' : '#8a5cff'} ${n * 6}deg, #23305a88 0)`;
  }
}
