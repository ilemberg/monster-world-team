// The very first thing: which family is this? A browser that is signed in goes straight into the game. Anybody else
// sees the families, picks one and types its password, or makes a new one (ilya, 2026-12-28). Only then the game itself
// is loaded. The rules (20 families, right or wrong password) are kept by the server, never here: supabase/migrations.
import '@fontsource/fredoka/500.css';
import '@fontsource/fredoka/600.css';
import '@fontsource/fredoka/700.css';
import { home, signIn, wipeHome } from './net/home';
import { lockOf, newSecret, proofOf } from './net/family';
import * as server from './net/server';

const MOST = 20, SHORTEST = 8;
const css = `#mw-fam { position: fixed; inset: 0; z-index: 1100; overflow: auto; display: flex; align-items: safe center; justify-content: center; background: #0b1020a8; font: 500 22px/1.35 Fredoka, system-ui, sans-serif; color: #23305a; text-align: center; padding: 20px; box-sizing: border-box; }
#mw-fam > form { background: #fffbef; border-radius: 34px; box-shadow: 0 10px 0 #0003; padding: 28px 36px; box-sizing: border-box; width: min(860px, 100%); } #mw-fam > form.small { width: min(560px, 100%); }
#mw-fam h1 { font-size: 40px; line-height: 1.15; font-weight: 700; margin: 0 0 18px; overflow-wrap: anywhere; } #mw-fam p { margin: 10px 0; } #mw-fam .bad { color: #d3345a; font-weight: 600; min-height: 30px; }
#mw-fam .all { display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 14px; margin-bottom: 20px; }
#mw-fam button { font: 600 24px/1.2 Fredoka, system-ui, sans-serif; color: #23305a; background: #ffe9a8; border: 0; border-radius: 18px; padding: 14px 20px; cursor: pointer; box-shadow: 0 5px 0 #0002; overflow-wrap: anywhere; } #mw-fam button:hover, #mw-fam button:focus-visible { outline: 5px solid #ffc928; } #mw-fam button:disabled { opacity: .5; cursor: default; }
#mw-fam button.go { background: #3ecf8e; color: #fff; } #mw-fam button.back { background: #e6e9f5; } #mw-fam button.away { background: #ff6b81; color: #fff; } #mw-fam button.link { background: none; box-shadow: none; font-size: 18px; font-weight: 500; text-decoration: underline; padding: 8px; margin-top: 12px; color: #6a7190; }
#mw-fam .row { display: flex; gap: 14px; justify-content: center; flex-wrap: wrap; } #mw-fam label { display: block; text-align: left; font-weight: 600; margin: 14px 0 0; }
#mw-fam input { font: 600 26px Fredoka, system-ui, sans-serif; color: #23305a; width: 100%; box-sizing: border-box; padding: 12px 18px; margin-top: 6px; border-radius: 16px; border: 4px solid #ffc928; background: #fff; outline: none; }`;

type Fam = { id: string; name: string };
/** names come from strangers: they are only ever put in as text */
const el = <K extends 'div' | 'form' | 'h1' | 'p' | 'label' | 'input' | 'button' | 'style'>(tag: K, more: object = {}, ...kids: Node[]): HTMLElementTagNameMap[K] => { const e = document.createElement(tag); Object.assign(e, more); e.append(...kids); return e; };
const tidy = (s: string) => s.normalize('NFC').replace(/[\u2018\u2019]/g, "'").replace(/[^\p{L}\p{M}\p{N}' .-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 20).trim();
const OFFLINE = 'The families cannot be reached. Is the internet on?';
const SAY: Record<server.Why, string> = { ok: '', wrong: 'That is not the password. Try again.', gone: 'This family is not there any more.', wait: 'Too many tries. Wait a while, then try again.', taken: 'There is already a family with this name. Pick another name.', full: `There are already ${MOST} families. One has to be deleted first.` };

/** Shows the cards one after the other until somebody is signed in. */
function askFamily(): Promise<void> {
  const root = el('div', { id: 'mw-fam' }); document.head.append(el('style', { textContent: css })); document.body.append(root);
  return new Promise((done) => {
    /** One card. `go` runs on Enter or the main button; the words it returns are shown in red, and the card stays. */
    const card = (small: boolean, title: string, inside: Node[], go?: () => Promise<string>) => {
      const bad = el('p', { className: 'bad' }), f = el('form', { className: small ? 'small' : '' }, el('h1', { textContent: title }), ...inside, bad); bad.setAttribute('role', 'alert'); let busy = false;
      f.addEventListener('submit', async (e) => {
        e.preventDefault(); if (busy || !go) return; busy = true; const b = [...f.querySelectorAll('button')]; b.forEach((q) => (q.disabled = true)); bad.textContent = '';
        try { bad.textContent = await go(); } catch { bad.textContent = OFFLINE; } busy = false; b.forEach((q) => (q.disabled = false)); if (bad.textContent) f.querySelector('input')?.select();
      });
      root.replaceChildren(f); (f.querySelector<HTMLElement>('input') ?? f.querySelector<HTMLElement>('button'))?.focus(); return bad;
    };
    const button = (text: string, className: string, onclick?: () => void) => el('button', { type: onclick ? 'button' : 'submit', textContent: text, className, onclick: onclick ?? null });
    const row = (...b: Node[]) => el('div', { className: 'row' }, ...b);
    const box = (label: string, more: Partial<HTMLInputElement>) => { const i = el('input', { spellcheck: false, required: true, ...more }); return { i, l: el('label', { textContent: label }, i) }; };
    const enter = (h: { id: string; name: string; secret: string }) => { signIn(h); root.remove(); done(); };

    async function pick(note = '') {
      card(false, 'Which family are you?', [el('p', { textContent: 'One moment...' })]); let all: Fam[];
      try { all = await server.families(); } catch { card(true, 'Which family are you?', [row(button('Try again', 'go', () => void pick()))]).textContent = OFFLINE; return; }
      const list = all.length ? [el('div', { className: 'all' }, ...all.map((f) => button(f.name, '', () => open(f))))] : [el('p', { textContent: 'There is no family yet. Make the first one!' })];
      card(false, 'Which family are you?', [...list, all.length < MOST ? row(button('➕ New family', 'go', make)) : el('p', { textContent: SAY.full })]).textContent = note;
    }
    function open(f: Fam) {
      const p = box('Password', { type: 'password', autocomplete: 'current-password' });
      card(true, f.name, [p.l, el('p'), row(button("Let's play!", 'go'), button('Back', 'back', () => void pick())), button('Delete this family', 'link', () => remove(f))], async () => {
        const r = await server.openFamily(f.id, await proofOf(f.id, p.i.value)); if (r.why === 'gone') { void pick(SAY.gone); return ''; } if (r.why !== 'ok') return SAY[r.why]; enter({ id: f.id, name: r.name!, secret: r.secret! }); return '';
      });
    }
    function make() {
      const n = box('Family name (everybody can see it)', { type: 'text', autocomplete: 'off', maxLength: 20 }), p = box(`Password (at least ${SHORTEST} letters or numbers)`, { type: 'text', autocomplete: 'new-password' });
      card(true, 'New family', [n.l, p.l, el('p', { textContent: 'Write the password down. You need it on every new computer.' }), row(button('Make our family', 'go'), button('Back', 'back', () => void pick()))], async () => {
        const name = tidy(n.i.value); if (!/[\p{L}\p{N}]/u.test(name)) return 'Type a family name first.'; if ([...p.i.value.normalize('NFC').trim()].length < SHORTEST) return `The password needs at least ${SHORTEST} letters or numbers.`;
        const id = crypto.randomUUID(), secret = newSecret(), r = await server.newFamily({ id, name, secret, proof: await proofOf(id, p.i.value), fam: (await lockOf(secret)).fam }); if (r.why !== 'ok') return SAY[r.why]; enter({ id, name, secret }); return '';
      });
    }
    function remove(f: Fam) {
      const p = box('Password', { type: 'password', autocomplete: 'off' });
      card(true, `Delete ${f.name}?`, [el('p', { textContent: "Logan's and Caleb's games in this family are gone for good, on every computer. Nobody can bring them back." }), p.l, el('p'), row(button('Delete for good', 'away'), button('No, go back', 'back', () => open(f)))], async () => {
        const r = await server.deleteFamily(f.id, await proofOf(f.id, p.i.value)); if (r.why !== 'ok' && r.why !== 'gone') return SAY[r.why]; wipeHome(f.id); void pick(`${f.name} is deleted.`); return '';
      });
    }
    void pick();
  });
}

if (server.online && !home() && !(window as any).__noLoop) await askFamily();
await import('./main');
export {};
