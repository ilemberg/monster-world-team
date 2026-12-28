// The learning engine from the plan. It keeps one record per child on this PC
// (localStorage, see save.ts), picks the next question, spaces reviews over days and decides
// when a skill is mastered. The child never sees any of this; the parent peek does.
import { ITEMS, LETTERS, lettersIn, readable, SUBJECTS, isTopic, makeQuestion, type Item, type Question, type Track } from './skills';
import { shuffle, type Sub } from './topics';
import { everybody, keepSafe, made, mend, readSave, writeSave, type Kid } from './save';

export type { Kid } from './save';
export interface Player { name: Kid; track: Track; color: string; blurb: string; face: string }
/** the two levels: a new player picks one of them */
export const KIDS: Player[] = [
  { name: 'Logan', track: 'math', color: '#ff8a1f', blurb: '3rd grade', face: '🧡' },
  { name: 'Caleb', track: 'reading', color: '#2ec4b6', blurb: 'Reading', face: '💚' },
];
const COLORS = ['#8a5cff', '#ff5ca8', '#2f8cff', '#e0483e', '#3aa648', '#c77d00'], FACES = ['💜', '💗', '💙', '❤️', '💚', '💛'];
/** Only Logan and Caleb play for now (ilya, 2026-12-27). True = the "New player" button is back; everything behind it still works. */
export const MORE = false;
/** everybody who plays on this computer: Logan, Caleb and the new players */
export const players = (): Player[] => [...KIDS, ...made().map((p, i) => ({ ...p, color: COLORS[i % 6], blurb: KIDS.find((k) => k.track === p.track)!.blurb, face: FACES[i % 6] }))];

interface ItemState {
  box: number;          // 0 learning, 1 later this session, 2 next session, 3 two days, 4 a week, 5 three weeks
  dueTurn: number;      // in-session due (turn counter)
  dueSession: number;   // due from this session on
  dueAt: number;        // due from this time on (ms)
  days: string[];       // days answered right without help (mastery needs 3)
  seen: number;
  right: number;
  wrong: number;
  last: number;         // turn last asked
  mastered: boolean;
  /** was learned once (what a badge counts; `mastered` can be lost again), and the questions of a topic that were missed: each comes back twice */
  once?: boolean; again?: number[];
}

/** a baby in the backpack, a follower who walks behind, a big one the child can ride */
export type PetStage = 'baby' | 'follower' | 'big';
export interface PetState {
  name: 'Caleb' | 'Logan' | 'Emma';
  xp: number;
  stage: PetStage;
  food: number;                    // snacks bought in the shop
  cared: Record<string, boolean>;  // feed / wash / nap done since the last game
  gamesSinceCare: number;
}
/** care and wins until it walks along, and until it is big enough to ride */
export const GROW_XP = 20, BIG_XP = 60;

import type { CarLook } from '../world/carLook';
import { sfx } from '../audio/sfx';
export interface Profile {
  name: Kid;
  track: Track;
  coins: number;
  level: number;        // highest step unlocked on the main ladder
  levels?: Partial<Record<Sub, number>>; // the same for the other subjects
  runs?: Partial<Record<Sub, number>>;   // new things right first time in a row, per subject
  placed: boolean;      // placement check done
  session: number;
  /** seconds played, counted until the first magical power comes (world/powers) */ played?: number;
  lastActive: number;
  turn: number;
  items: Record<string, ItemState>;
  log: Record<string, { q: number; right: number; secs: number }>; // per day
  intro: Record<string, number>;
  owned: string[];                 // things bought in the shop
  wear: Record<string, string>;    // what's being worn, by slot
  pet?: PetState; // per kind of question: guided questions left after its worked example
  recent: { right: boolean; ms: number }[];
  /** the rescue mission's progress (world/mission.ts) */
  mission?: { phase: number; crew: number; gates: number; cave: boolean };
  /** the baby rescued on the mission, who follows as a second pet */
  pet2?: { name: string; i: number };
  /** the second mission (world/mission2.ts) and the baby the town gives you for it */
  mission2?: { phase: number; hall: boolean };
  /** the space base: past the guards, and how many trips to space */
  space?: { in?: boolean; trips: number };
  pet3?: { name: string; i: number };
  /** which hidden treasure chests have been opened (world/extras.ts) */
  treasure?: number[];
  /** monster friends made on the mission (actors/friends.ts) */
  friends?: Record<string, { said: 'yes' | 'sorry' | 'no'; joined: boolean; with: boolean; hearts: number }>;
  /** everything found so far: exhibits, secrets, quests (ids like `nature:trex`) */
  found?: string[];
  /** which kinds of animals and monsters were found with the binoculars (world/binoculars.ts) */
  spotted?: string[];
  /** what is in the backpack to ride on or fly with (world/rides.ts) */
  gear?: string[];
  /** what the child carries from the party stall: balloons, a light-up stick, throws of confetti (world/desert.ts) */
  party?: { balloons: boolean; stick: boolean; confetti: number };
  /** the cuddly toys won in the theme park (world/park/games.ts) */
  plush?: number[];
  /** toys from the toy store, in the backpack (world/stores/toys.ts), and what stands in the playroom at home (world/stores/playroom.ts) */
  toys?: string[]; /** hats for the pet, and the one it wears */ petHats?: string[]; petHat?: string; playroom?: string[]; playLook?: string; /** the colour of the child's beach house */ beachPaint?: number; /** the fish made in the aquarium (world/aqua/myFish.ts); the newest six swim there */ myFish?: string[]; /** the child's own robot (world/isles/robo/workshop.ts): head, body, legs, paint, name */ myBot?: { h: number; b: number; l: number; c: number; name?: string };
  /** the cars that live in the child's garage (world/lots/garage.ts) */
  garage?: { id: string; look: CarLook }[];
  /** the monster horses who are friends, the one ridden last, and their hair: [mane, colour, hat] (world/horses) */
  horses?: string[]; horse?: string; horseLooks?: Record<string, [number, number, number]>;
  /** the dragons who are friends, and the one ridden last (world/drake/dragons.ts) */
  dragons?: string[]; dragon?: string;
  /** the robot suits from Robot Island (world/isles/suits.ts) */
  bots?: string[];
  /** race cars won on Race Island, the one that stands in the garage, and the fastest lap in seconds (world/isles/race) */
  racers?: string[]; racer?: string; bestLap?: number;
  /** books from the library that are in the backpack */
  books?: string[];
  /** the best score in every arcade game (ui/arcade) */
  scores?: Record<string, number>;
  /** the longest fish of each kind, in inches */
  fish?: Record<string, number>;
  /** fish waiting to be sold: which kind and how long */ bucket?: [string, number][]; /** how many fish were sold so far */ sold?: number;
  /** the child's superhero name, from the name machine at HERO HQ */ hero?: string; /** the robot Two of mission 11, as the child made it: shirt|hat|name */ two?: string; /** Blank of mission 12: the face the child drew (`BlankLook` in missions/blank.ts) */ blank?: { eyes: number; mouth: number; extra: number; color: number; name: string; lines?: number[][] };
  /** the tower that is a robot (world/blocko): seconds ridden so far, GONE = it flew away for good */ blocko?: number;
  /** how many jobs were done at each station (world/lots/jobs.ts) */
  jobs?: Record<string, number>;
  /** the level and the badges the child was already told about (learn/awards.ts): 1 bronze, 2 silver, 3 gold, 4 rainbow */
  rank?: number; badges?: Record<string, number>;
  /** the missions from the third on (world/tales): how far, 99 = done, and the pets given for them */
  story?: Record<string, number>; pets?: string[];
  /** how often this child was started over: the save after a restart beats every older one (learn/save.ts) */
  era?: number;
  /** when each computer last saved this game: tells whether one save already holds everything of another */
  clock?: Record<string, number>;
}

const WHO = 'mw.who';
const DAY = 86400000;
/** a day is a day where the family lives, not in UTC */
const today = () => { const d = new Date(); return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); };
/** a fact counts as known by heart when the child starts to answer within this time (ms) */
const QUICK = 3000;
/** something learned is checked again after this many days */
const CHECK = 30;
const isFact = (id: string) => id.startsWith('x:') || id.startsWith('d:');
/** the places a word has on Caleb's ladder (those that do not exist are passed over) */
export const wordIds = (w: string) => ['read', 'read2', 'trick'].map((k) => `${k}:${w.toLowerCase()}`);
/** A new kind of question gets the worked example and two guided questions; facts and words share one per kind. */
const family = (id: string) => (/^(x|d|first|last|read|spell|read2|spell2|trick|sent):/.test(id) ? id.split(':')[0] : id);

/** a save with everything in it that a new game starts with */
function whole(name: Kid, p: Profile | null): Profile { const track = players().find((k) => k.name === name)?.track ?? p?.track ?? 'reading'; return { track, coins: 0, level: 1, placed: track === 'reading', session: 0, lastActive: 0, turn: 0, items: {}, log: {}, recent: [], intro: {}, owned: [], wear: {}, ...p, name }; }
export function loadProfile(name: Kid): Profile {
  const p = whole(name, mend(name)); keepSafe(name);
  // a new session after an hour away
  if (Date.now() - p.lastActive > 3600000) p.session++;
  return p;
}
export const saveProfile = (p: Profile) => writeSave(p);
/** who plays in this window (every window has its own player; tests on this computer may say it beforehand) */
export const whoIsPlaying = (): Kid | null => { const w = sessionStorage.getItem(WHO) ?? (/^(localhost|127\.)/.test(location.hostname) ? localStorage.getItem(WHO) : null); return w && everybody().includes(w) ? w : null; };
export const setWho = (k: Kid) => sessionStorage.setItem(WHO, k);

export interface Asked {
  q: Question;
  isNew: boolean;     // first time: show the worked example first
  guided: boolean;    // show the hint from the start (and it doesn't count)
  placement: boolean;
  /** still being learned: big problems are worked box by box in the grid */
  scaffold?: boolean;
}

export class Learner {
  p: Profile;
  private placementQ: string[] = [];
  private placementRight = 0;
  private slow = 0; // questions left with "take your time" and the hint showing
  /** how often each thing came up in the current game */
  private inGame: Record<string, number> = {};
  /** new topics shown in this game, and the subjects still to come (each one twice, never the same twice in a row) */
  private newTopics = 0;
  private bag: Sub[] = [];
  private lastSub: Sub | null = null;
  /** facts a story already used */ private used = new Set<string>();
  startGame() { this.inGame = {}; this.newTopics = 0; this.used.clear(); }

  constructor(name: Kid) {
    this.p = loadProfile(name);
    // Logan: quickly confirm steps 1 and 2, then start at step 3
    if (!this.p.placed && this.p.track === 'math') {
      const pick = (step: number, n: number) => ITEMS('math').filter((i) => i.step === step).sort(() => Math.random() - 0.5).slice(0, n).map((i) => i.id);
      this.placementQ = [...pick(1, 4), ...pick(2, 4)];
    }
    // saves from before learned things were checked again: they come up over the next month, not all at once
    Object.values(this.p.items).filter((s) => s.mastered && !s.once).forEach((s, i) => { s.once = true; s.dueTurn = s.dueSession = 0; s.dueAt = Date.now() + (2 + (i * 11) % (CHECK - 2)) * DAY; });
    saveProfile(this.p);
  }

  get track() { return this.p.track; }
  /** Logan's ladder: the times and division tables, and half of everything is math */
  private get facts() { return this.p.track === 'math'; }
  /** On how many days something has to be right, without a miss in between, until it is learned. Caleb mostly picks one of three, which is easy to guess: one day more. */
  private get needDays() { return this.facts ? 3 : 4; }

  private st(id: string): ItemState {
    return (this.p.items[id] ??= { box: 0, dueTurn: 0, dueSession: 0, dueAt: 0, days: [], seen: 0, right: 0, wrong: 0, last: -99, mastered: false });
  }
  private due(id: string) {
    const s = this.p.items[id];
    return !!s && s.dueTurn <= this.p.turn && s.dueSession <= this.p.session && s.dueAt <= Date.now();
  }
  private accuracy() {
    const r = this.p.recent.slice(-5);
    return r.length < 3 ? 1 : r.filter((x) => x.right).length / r.length;
  }

  /** Was this letter taught, or did the child already read or spell a word with it? */
  private knowsLetter(l: string) { return !!this.p.items[`first:${l}`]?.seen || ITEMS('reading').some((i) => (this.p.items[i.id]?.box ?? 0) >= 2 && lettersIn(i.id).includes(l)); }
  /** the letters still to be taught, in order; nothing with one of them in it is asked before its turn */
  private newLetters() { return this.track === 'reading' ? LETTERS.filter((l) => !this.knowsLetter(l)) : []; }
  /** (a topic of words waits for its letters even if an older save has met it already) */
  private tooSoon(left: string[]) { return (i: Item) => !!left.length && (isTopic(i.id) ? !readable(i.id, left) : !this.p.items[i.id] && left.some((l) => i.id === `first:${l}` || lettersIn(i.id).includes(l))); }
  /** can this child read these words by now? */
  canRead(text: string) { const w = text.toLowerCase().match(/[a-z]+/g) ?? [], left = this.newLetters(); return this.track === 'math' || (!w.some((x) => left.some((l) => x.includes(l))) && (this.p.level >= 5 || w.every((x) => x.length <= 3))); } // (longer words come with step 5)
  /** Words for a story, the ones that help this child most first: those it can read, and of these what it is still learning. */
  best<T>(l: T[], word: (x: T) => string): T[] {
    const k = new Map(l.map((x) => { const w = word(x), s = wordIds(w).map((id) => this.p.items[id]).find(Boolean); return [x, (this.canRead(w) ? 0 : 3) + (s ? (s.box <= 1 ? 0 : s.box < 5 ? 1 : 2) : 1) + Math.random() * 1.5]; })); return [...l].sort((a, b) => k.get(a)! - k.get(b)!);
  }

  levelOf(sub: Sub) { return sub === SUBJECTS[this.track][0].sub ? this.p.level : (this.p.levels?.[sub] ?? 1); }
  private nextSub(): Sub {
    // Logan: half of everything is math (the ladder with all the facts counts double, everyday math once)
    if (!this.bag.length) { const s = SUBJECTS[this.track].map((x) => x.sub); if (this.facts) s.push(s[0]); this.bag = [...shuffle([...s]), ...shuffle([...s])]; }
    const i = Math.max(0, this.bag.findIndex((s) => s !== this.lastSub));
    return (this.lastSub = this.bag.splice(i, 1)[0]);
  }
  /** Logan started past the times and division tables: half of the ladder's turns go to those facts (every one is asked until all were seen, then the ones that are due), the other half to the step he is on. */
  private table(all: Item[], level: number, fresh: (id: string) => boolean): string | undefined {
    const items = this.p.items, open = all.filter((i) => isFact(i.id) && i.step < level && !items[i.id]);
    const shaky = all.filter((i) => isFact(i.id) && items[i.id] && items[i.id].box <= 1).map((i) => i.id); // first the ones that did not go well
    const again = shaky.find((id) => this.due(id) && fresh(id)); if (again) return again; const old = all.filter((i) => isFact(i.id) && items[i.id] && this.due(i.id) && fresh(i.id)).sort((a, b) => items[a.id].dueAt - items[b.id].dueAt)[0]?.id;
    if (old && (!open.length || shaky.length >= 8 || Math.random() < 0.35)) return old; if (!open.length || shaky.length >= 8) return;
    const x = open.filter((i) => i.id[0] === 'x'), pool = x.length && Math.random() < 0.6 ? x : open; return pool[Math.floor(Math.random() * pool.length)].id;
  }
  /** One item of a subject: 3 in 4 at the edge or due, 1 in 4 something already known. */
  private pick(sub: Sub, must = false): string | undefined {
    let all = ITEMS(this.track).filter((i) => i.sub === sub); const items = this.p.items, turn = this.p.turn, level = this.levelOf(sub), main = sub === SUBJECTS[this.track][0].sub, tables = main && this.facts && level > 2;
    // nothing comes back within 5 turns, and nothing more than twice in one game
    const fresh = (id: string) => turn - (items[id]?.last ?? -99) > 5 && (this.inGame[id] ?? 0) < (main ? 2 : 1);
    if (tables && !must) { const f = Math.random() < 0.5 ? this.table(all, level, fresh) : undefined; if (f) return f; all = all.filter((i) => !isFact(i.id)); }
    // nothing to read before its letters were met
    const left = this.newLetters(), soon = this.tooSoon(left); if (!main) all = all.filter((i) => !soon(i));
    const seen = all.filter((i) => items[i.id]);
    const known = seen.filter((i) => items[i.id].box >= 2 || items[i.id].mastered).map((i) => i.id).filter(fresh);
    let id: string | undefined;
    // below the current step, unseen things were confirmed by placement and count as known
    const below = all.filter((i) => i.step < level && !items[i.id] && !soon(i));
    if (below.length) known.push(below[Math.floor(Math.random() * below.length)].id);
    if (!id && known.length && Math.random() < 0.25) {
      const dueK = known.filter((k) => this.due(k));
      id = (dueK.length ? dueK : known)[Math.floor(Math.random() * (dueK.length || known.length))];
    }
    if (!id) {
      const learning = seen.filter((i) => items[i.id].box <= 1 && !items[i.id].mastered).map((i) => i.id);
      const dueL = learning.filter((k) => this.due(k) && fresh(k));
      const dueLong = seen.filter((i) => items[i.id].box >= 2 && this.due(i.id) && fresh(i.id)).map((i) => i.id);
      // only take on something new while the child is getting about 4 of 5 right and has few things in the air
      const canNew = this.accuracy() >= 0.6 && learning.length < (main ? 6 : 5) && (main || this.newTopics < 2);
      const unseen = all.filter((i) => i.step <= level && !items[i.id] && !soon(i) && !i.id.startsWith('first:'));
      // the current step goes first, then anything left below it
      const low = unseen.some((i) => i.step === level) ? level : unseen.length ? Math.min(...unseen.map((i) => i.step)) : 0;
      let newOnes = unseen.filter((i) => i.step === low).map((i) => i.id);
      // letters come in their order, and later in turns with words made of the letters met so far
      if (main && left.length && (!newOnes.length || level === 4 || Math.random() < 0.5)) newOnes = [`first:${left[0]}`];
      if (dueL.length) id = dueL[0];
      else if (dueLong.length) id = dueLong[0];
      else if (canNew && newOnes.length) id = newOnes[Math.floor(Math.random() * newOnes.length)];
      else {
        // nothing due: the least recently seen thing still being learned, else anything known
        const pool = (learning.filter(fresh).length ? learning.filter(fresh) : known.length ? known : seen.map((i) => i.id).filter(fresh));
        const old = (l: string[]) => l.sort((a, b) => (items[a]?.last ?? -99) - (items[b]?.last ?? -99))[0];
        id = old(pool);
        if (!id && must) id = old(all.map((i) => i.id).filter((i) => i in items && (this.inGame[i] ?? 0) < 2)) ?? newOnes[0] ?? all[0].id;
      }
    }
    return id;
  }

  /** a topic with a missed question asks exactly that one */
  private make(id: string) { return makeQuestion(this.track, id, this.p.items[id]?.again?.[0], this.newLetters()); }

  /** The next question. The subjects take turns; a miss comes back first. */
  next(opts: { mixed?: boolean } = {}): Asked {
    // the big boss duel mixes everything practised so far, one kind after another
    if (opts.mixed && !this.placementQ.length) {
      const items = this.p.items, soon = this.tooSoon(this.newLetters()), seen = ITEMS(this.track).filter((i) => items[i.id] && (this.inGame[i.id] ?? 0) < 1 && !soon(i));
      const fams = [...new Set(seen.map((i) => family(i.id)))];
      if (seen.length >= 4) {
        const fam = fams[Math.floor(Math.random() * fams.length)], pool = seen.filter((i) => family(i.id) === fam);
        const id = pool[Math.floor(Math.random() * pool.length)].id;
        this.inGame[id] = (this.inGame[id] ?? 0) + 1;
        return { q: this.make(id), isNew: false, guided: this.slow > 0, placement: false, scaffold: (items[id]?.box ?? 0) < 2 };
      }
    }
    if (this.placementQ.length) {
      const id = this.placementQ[0];
      return { q: this.make(id), isNew: false, guided: false, placement: true };
    }
    // a missed question comes back within a few turns, whatever its subject
    const items = this.p.items, soon = this.tooSoon(this.newLetters()), back = ITEMS(this.track).find((i) => items[i.id]?.box === 0 && !soon(i) && items[i.id].wrong > 0 && this.due(i.id) && (this.inGame[i.id] ?? 0) < 2 && this.p.turn - items[i.id].last > 2);
    let id = back?.id;
    for (let n = 0; !id && n < 10; n++) id = this.pick(this.nextSub());
    id ??= this.pick(SUBJECTS[this.track][0].sub, true)!;
    this.inGame[id] = (this.inGame[id] ?? 0) + 1;
    const fam = family(id), topic = isTopic(id), letter = fam === 'first' ? id.slice(6) : '', isNew = letter ? !this.knowsLetter(letter) : this.p.intro[fam] == null;
    // a new topic starts with its mini lesson; a new kind of sum or word also gets two questions done together
    if (isNew) { this.p.intro[fam] ??= topic ? 0 : 2; if (topic) this.newTopics++; } // (every letter has its own lesson)
    const guided = this.p.intro[fam] > 0 || this.slow > 0;
    return { q: this.make(id), isNew, guided, placement: false, scaffold: (this.p.items[id]?.box ?? 0) < 2 };
  }

  /** A question to answer while something is moving (the doors of a race): only what this child has met before or is past, and only if it is `ok` to read that fast. */
  quickOne(ok: (q: Question) => boolean): Asked {
    const items = this.p.items, soon = this.tooSoon(this.newLetters()), all = ITEMS(this.track).filter((i) => !soon(i)), met = all.filter((i) => items[i.id] ? items[i.id].last !== this.p.turn - 1 && (this.inGame[i.id] ?? 0) < 1 : i.step < this.levelOf(i.sub)), first = all.filter((i) => i.step === 1);
    const old = (l: typeof all) => shuffle([...l]).sort((a, b) => Number((items[b.id]?.box ?? 3) < 3) - Number((items[a.id]?.box ?? 3) < 3)); let last: Question | null = null; // what is still being learned comes first
    for (const i of [...old(met), ...shuffle([...first])]) { const q = this.make(i.id); last = q; if (ok(q)) { this.inGame[i.id] = (this.inGame[i.id] ?? 0) + 1; return { q, isNew: false, guided: false, placement: false }; } }
    return { q: last!, isNew: false, guided: false, placement: false };
  }

  /** Record an answer. Returns a flag when the child seems to be guessing. */
  answer(a: Asked, right: boolean, helped: boolean, ms: number, /** until the child began to answer: typing is not thinking */ think = ms): { slowDown: boolean; mastered: boolean; levelUp: boolean } {
    const p = this.p, id = a.q.item, day = today(); sfx(right ? 'right' : 'wrong');
    const log = (p.log[day] ??= { q: 0, right: 0, secs: 0 });
    log.q++; if (right) log.right++; log.secs += Math.min(ms, 60000) / 1000;
    p.recent.push({ right, ms }); if (p.recent.length > 12) p.recent.shift();
    let mastered = false, levelUp = false;
    if (a.placement) {
      this.placementQ.shift();
      const s = this.st(id); s.seen++; s.last = p.turn;
      p.intro[family(id)] = 0; // checked in placement: no worked example needed
      if (right) { this.placementRight++; s.right++; s.box = 3; s.dueAt = Date.now() + 2 * DAY; }
      else { s.wrong++; s.box = 0; s.dueTurn = p.turn + 3; }
      if (!this.placementQ.length) {
        // most right: start at step 3; else start at step 1 or 2
        p.level = this.placementRight >= 7 ? 3 : this.placementRight >= 4 ? 2 : 1;
        p.placed = true;
      }
      p.turn++; saveProfile(p);
      return { slowDown: false, mastered, levelUp };
    }
    const s = this.st(id), item = ITEMS(p.track).find((i) => i.id === id)!, sub = item.sub, runs = (p.runs ??= {}), main = sub === SUBJECTS[p.track][0].sub, level = this.levelOf(sub);
    const first = s.seen === 0;
    s.seen++; s.last = p.turn;
    const fam = family(id);
    if (a.guided && this.p.intro[fam] > 0) this.p.intro[fam]--;
    if (this.slow > 0) this.slow--;
    if (right && !helped && !a.guided) {
      s.right++;
      const quick = think <= QUICK;
      s.box = Math.min(5, s.box + 1);
      // Logan's facts: known at once = back in a week; right but slow = never more than a week away
      if (isFact(id)) s.box = quick ? (first ? 4 : s.box) : Math.min(4, s.box);
      this.fixed(s, a.q.v);
      if (s.box === 1) s.dueTurn = p.turn + 4;
      if (s.box === 2) s.dueSession = p.session + 1;
      if (s.box === 3) s.dueAt = Date.now() + 2 * DAY;
      if (s.box === 4) s.dueAt = Date.now() + 7 * DAY;
      if (s.box === 5) s.dueAt = Date.now() + 21 * DAY;
      // facts also need to be quick (about 3 seconds) to count toward mastery
      if ((!isFact(id) || quick) && !s.days.includes(day)) s.days.push(day);
      if (s.days.length >= this.needDays && !s.mastered) { s.mastered = true; mastered = true; }
      if (s.mastered) this.checkLater(s);
      // a run of new things right first time: step up early (Caleb's letters go on beside the steps, so they count as well)
      if ((first || s.seen <= 3) && (!this.facts || item.step === level)) runs[sub] = (runs[sub] ?? 0) + 1;
    } else if (right) {
      s.right++; s.dueTurn = p.turn + 3;
    } else {
      s.wrong++; s.box = 0; s.dueTurn = p.turn + 3; s.dueSession = 0; s.dueAt = 0;
      s.days = []; s.mastered = false; if (a.q.v != null) s.again = [a.q.v, ...(s.again ?? []).filter((v) => v !== a.q.v), a.q.v].slice(0, 8);
      if (!this.facts || item.step === level) runs[sub] = 0;
    }
    // unlock the next step when most of this one is learned, or after a quick run of rights
    const mine = ITEMS(p.track).filter((i) => i.sub === sub), step = mine.filter((i) => i.step === level && !(p.track === 'reading' && main && level === 1 && LETTERS.indexOf(i.id.slice(6)) >= 8));
    const learned = step.filter((i) => (p.items[i.id]?.box ?? 0) >= 2).length;
    // words need letters: the first eight before words begin, all of them before sh, ch and tricky words
    const left = main ? this.newLetters().length : 0, ready = !left || (level === 1 ? LETTERS.length - left >= 8 : level !== 4);
    if (ready && level < Math.max(...mine.map((i) => i.step)) && (learned >= Math.ceil(step.length * 0.8) || (runs[sub] ?? 0) >= (main ? 8 : 5))) {
      if (main) p.level++; else (p.levels ??= {})[sub] = level + 1;
      runs[sub] = 0; levelUp = true;
    }
    // guessing: several fast wrong answers in a row
    const last4 = p.recent.slice(-4), fastWrong = last4.filter((r) => !r.right && r.ms < 2500).length;
    const slowDown = fastWrong >= 3;
    if (slowDown) { this.slow = 2; p.recent = []; }
    p.turn++;
    saveProfile(p);
    return { slowDown, mastered, levelUp };
  }

  /** a right or wrong move in a game that is not a question of the ladder: it only counts as practice */
  practice(right: boolean) { sfx(right ? 'right' : 'wrong', { vol: 0.8 }); const l = (this.p.log[today()] ??= { q: 0, right: 0, secs: 0 }); l.q++; if (right) l.right++; l.secs += 6; saveProfile(this.p); }
  private checkLater(s: ItemState) { s.once = true; s.box = 5; s.dueTurn = s.dueSession = 0; s.dueAt = Date.now() + CHECK * DAY; }
  /** a missed question of a topic was right this time */
  private fixed(s: ItemState, v?: number) { const i = v == null ? -1 : (s.again ?? []).indexOf(v); if (i >= 0) { s.again!.splice(i, 1); if (!s.again!.length) delete s.again; } }
  /** What a mission or story showed about things on the ladders (`skills` = their ids): a right answer moves them on like one in a game, a miss brings them back in the next games. */
  shown(skills: string[], right: boolean) {
    const p = this.p, day = today(), soon = this.tooSoon(this.newLetters());
    for (const id of skills) {
      const item = ITEMS(p.track).find((i) => i.id === id); if (!item || (!p.items[id] && ((!right || !this.facts) && item.step > this.levelOf(item.sub) || soon(item)))) continue; // (not this child's turn to learn it yet)
      const known = !!p.items[id], due = !known || this.due(id), s = this.st(id); s.seen++; s.last = p.turn;
      if (!right) { s.wrong++; s.box = 0; s.days = []; s.mastered = false; s.dueTurn = p.turn + 1; s.dueSession = s.dueAt = 0; continue; }
      s.right++; if (!due) continue; s.box = Math.min(isFact(id) ? 4 : 5, Math.max(this.facts ? 2 : 1, s.box + 1)); s.dueSession = p.session + 1; s.dueAt = s.box < 3 ? 0 : Date.now() + [2, 7, 21][s.box - 3] * DAY;
      if (!isFact(id) && !s.days.includes(day)) s.days.push(day); if (s.days.length >= this.needDays) s.mastered = true; if (s.mastered) this.checkLater(s);
    }
    saveProfile(p);
  }
  /** A times fact (a × b) or division fact (a × b ÷ a = b) for a story: the one the child needs most of those that fit, never the same twice in one story. `skill` is its id. */
  fact(kind: 'x' | 'd', fits: (a: number, b: number) => boolean = () => true): { a: number; b: number; skill: string } {
    const l: { a: number; b: number; skill: string; k: number }[] = [];
    for (let a = 2; a <= 12; a++) for (let b = 2; b <= 12; b++) if (fits(a, b)) {
      const lo = Math.min(a, b), hi = Math.max(a, b), skill = kind === 'x' ? `x:${lo}x${hi}` : `d:${lo * hi}/${lo}`, s = this.p.items[skill];
      l.push({ a, b, skill, k: (this.used.has(skill) ? 10 : 0) + (!s ? 1 : this.due(skill) ? (s.box <= 1 ? 0 : 2) : s.box <= 1 ? 1 : 3) + Math.random() * 0.9 });
    }
    const f = l.sort((p, q) => p.k - q.k)[0] ?? { a: 3, b: 4, skill: '', k: 0 }; this.used.add(f.skill); return { a: f.a, b: f.b, skill: f.skill };
  }
  addCoins(n: number) { if (Number.isFinite(n)) this.p.coins += n; saveProfile(this.p); }
  save() { saveProfile(this.p); }
  choosePet(name: PetState['name']) { this.p.pet = { name, xp: 0, stage: 'baby', food: 2, cared: {}, gamesSinceCare: 0 }; saveProfile(this.p); }
  /** Feed, wash or nap. Returns what happened; feeding needs a snack. */
  care(kind: 'feed' | 'wash' | 'nap'): { ok: boolean; grew: boolean; why?: string } {
    const pet = this.p.pet; if (!pet) return { ok: false, grew: false };
    if (kind === 'feed' && pet.food <= 0) return { ok: false, grew: false, why: 'nofood' };
    if (pet.cared[kind]) return { ok: false, grew: false, why: 'done' };
    if (kind === 'feed') pet.food--;
    pet.cared[kind] = true; pet.gamesSinceCare = 0; pet.xp += 1;
    const grew = this.checkGrow();
    saveProfile(this.p); return { ok: true, grew };
  }
  /** Care since the last game gives a super move in the next one. */
  get petBonus() { const c = this.p.pet?.cared ?? {}; return !!(c.feed || c.wash || c.nap); }
  /** After a game: growth from the win, care needs come back. */
  petAfterGame(): boolean {
    const pet = this.p.pet; if (!pet) return false;
    pet.xp += 3; pet.cared = {}; pet.gamesSinceCare++;
    const grew = this.checkGrow();
    saveProfile(this.p); return grew;
  }
  /** one stage at a time, so that no child misses one of the two big moments */
  private checkGrow() { const pet = this.p.pet!; if (pet.stage === 'baby' && pet.xp >= GROW_XP) { pet.stage = 'follower'; return true; } if (pet.stage === 'follower' && pet.xp >= BIG_XP) { pet.stage = 'big'; return true; } return false; }
  get petMood(): 'happy' | 'sleepy' | 'grumpy' { const n = this.p.pet?.gamesSinceCare ?? 0; return n >= 5 ? 'grumpy' : n >= 3 ? 'sleepy' : 'happy'; }
  buyFood(price: number) { if (!this.p.pet || this.p.coins < price) return false; this.p.coins -= price; this.p.pet.food++; saveProfile(this.p); return true; }

  /** Buy something: false when there aren't enough coins. */
  buy(id: string, price: number) {
    if (this.p.owned.includes(id)) return true;
    if (this.p.coins < price) return false;
    this.p.coins -= price; this.p.owned.push(id); saveProfile(this.p); return true;
  }
  /** Put it on, or take it off if it's already on. */
  toggleWear(slot: string, id: string) {
    if (this.p.wear[slot] === id) delete this.p.wear[slot]; else this.p.wear[slot] = id;
    saveProfile(this.p);
  }
}

/** Numbers for the parent peek. */
export function progressOf(name: Kid) {
  const saved = readSave(name); if (!saved) return null; const p = whole(name, saved);
  const count = (its: Item[]) => {
    const ids = its.map((i) => i.id), m = ids.filter((id) => p.items[id]?.mastered).length, l = ids.filter((id) => p.items[id] && !p.items[id].mastered).length;
    return { total: ids.length, mastered: m, learning: l, fresh: ids.length - m - l };
  };
  const [main, ...others] = SUBJECTS[p.track], all = ITEMS(p.track), first = all.filter((i) => i.sub === main.sub);
  const steps = [...new Set(first.map((i) => i.step))].map((step) => ({ step, ...count(first.filter((i) => i.step === step)) }));
  const subjects = others.map((x) => ({ name: x.name, level: p.levels?.[x.sub] ?? 1, ...count(all.filter((i) => i.sub === x.sub)) }));
  const days = Object.entries(p.log).sort(([a], [b]) => (a < b ? 1 : -1)).slice(0, 7);
  const struggling = Object.entries(p.items).filter(([, s]) => !s.mastered && s.wrong >= 2).sort(([, a], [, b]) => b.wrong - a.wrong).slice(0, 8).map(([id, s]) => ({ id, wrong: s.wrong, right: s.right }));
  return { p, main: main.name, steps, subjects, days, struggling };
}
