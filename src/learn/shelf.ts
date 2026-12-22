// Which book comes off the shelf, and what the child has at home. Every book is read in the big
// story book (ui/book.ts); a book taken along stays in the backpack and can be read anywhere.
import { STORE_BOOKS } from './storeBooks';
import { STORIES, storyById, type Shelf, type Story } from './stories';
import type { Learner } from './engine';
import type { LearnUi } from '../ui/learnUi';
import type { StoryBook } from '../ui/book';

export class Shelves {
  private last = '';
  constructor(private k: { ui: LearnUi; book: StoryBook; learner: () => Learner | null; pay: (n: number) => void; title: (t: string) => void }) {}
  /** a surprise from one shelf, or from all of them: new books that fit the child come first */
  choose(shelf: Shelf | null): Story {
    const p = this.k.learner()?.p, easy = p?.track === 'reading', all = STORIES.filter((s) => !shelf || s.shelf === shelf), fresh = (s: Story) => !p?.found?.includes(`book:${s.id}`);
    for (const l of [all.filter((s) => fresh(s) && s.easy === easy), all.filter(fresh), all.filter((s) => s.easy === easy), all]) { const q = l.filter((s) => s.id !== this.last); if (q.length) { const s = q[Math.floor(Math.random() * q.length)]; this.last = s.id; return s; } } return all[0];
  }
  async read(st: Story, price = 0) {
    const L = this.k.learner(); if (!L) return; const has = L.p.books?.includes(st.id) ?? false; let paid = 0;
    const r = await this.k.book.read(st, has, () => { const f = (L.p.found ??= []); if (f.includes(`book:${st.id}`)) return; f.push(`book:${st.id}`); if (st.shelf !== 'mine') { paid = 5; this.k.pay(5); } L.save(); }, price);
    const n = L.p.found?.filter((q) => q.startsWith('book:') && !q.startsWith('book:own')).length ?? 0, all = STORIES.length + STORE_BOOKS.length; let t = '';
    if (r.take && !has && L.p.coins < price) t = `🪙 It costs ${price} coins. Read a new book to win 5!`; else if (r.take && !has) { if (price) this.k.pay(-price); (L.p.books ??= []).push(st.id); L.save(); t = `🎒 "${st.title}" is in your backpack!`; } else if (!r.take && has && r.done) { L.p.books = L.p.books!.filter((q) => q !== st.id); L.save(); t = `📚 "${st.title}" is back on its shelf.`; }
    if (paid && n === all) { this.k.pay(100); this.k.title('Book hero!'); t = `🏆 You read all ${n} books! +100 coins`; } else if (paid) t = `${t} 📖 ${n} of ${all} books read. +5 coins`;
    if (t) this.k.ui.toast(t.trim(), 4);
  }
  get own() { return this.k.learner()?.p.books ?? []; }
  /** the books in the backpack */
  async mine() {
    let st: Story | null = null; await this.k.ui.pickGrid('My books', () => null, () => this.own.map((id) => { const s = storyById(id)!; return { icon: s.icon, name: s.title }; }), (i) => { st = storyById(this.own[i]) ?? null; return false; }, 4); if (st) await this.read(st);
  }
}
