// Says all reading words, questions and books in advance (public/voice/pack-learn and pack-books), with the
// full-size model. Run it again when words, questions or stories change; lines it does not hold are simply
// made in the game. See README.md. Usage: node tools/voice/pack.mjs model-full.onnx [work folder]
import os from 'node:os'; import fs from 'node:fs'; import path from 'node:path'; import { spawn, spawnSync } from 'node:child_process';
import { createServer } from 'vite'; import * as ort from 'onnxruntime-node';
const fresh = process.argv.includes('--all'), [model, work = '/tmp/voice-pack', share = ''] = process.argv.slice(2).filter((x) => x !== '--all'), // `share`: this process only makes every n-th line (it starts these helpers itself)
  root = path.resolve(import.meta.dirname, '../..'); fs.mkdirSync(work, { recursive: true });
if (!share) { const n = os.cpus().length; await Promise.all(Array.from({ length: n }, (_, i) => new Promise((ok, no) => spawn(process.execPath, [import.meta.filename, model, work, `${i}/${n}`, ...(fresh ? ['--all'] : [])], { stdio: 'inherit' }).on('exit', (c) => (c ? no(new Error('helper failed')) : ok()))))); }
const [me, all] = share.split('/').map(Number); let num = 0;
// every process has to come to the same questions
{ let a = 7; Math.random = () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const vite = await createServer({ root, server: { middlewareMode: true, hmr: false, ws: false }, appType: 'custom', logLevel: 'error' }), get = (f) => vite.ssrLoadModule(f);
const { Speech } = await get('/src/audio/speech/core.ts'), { pieces } = await get('/src/audio/speech/text.ts'), { packKey } = await get('/src/audio/speech/key.ts'), { castOf } = await get('/src/audio/speech/cast.ts');
const skills = await get('/src/learn/skills.ts'), { STORIES } = await get('/src/learn/stories.ts'), { STORE_BOOKS } = await get('/src/learn/storeBooks.ts');

// what the game says, just as it says it (ui/learnUi.ts, ui/book.ts)
const QUIZ = { rate: 0.85, pitch: 1.1 }, TAP = { rate: 0.75 }, lists = { learn: new Map(), books: new Map() };
const put = (list, text, style, words = false) => { if (text && /\w/.test(text)) lists[list].set(`${JSON.stringify(style)}${text}`, { text, style, words }); };
for (const it of skills.ITEMS('reading')) for (let i = 0; i < 80; i++) { const q = skills.makeQuestion('reading', it.id); put('learn', q.say, QUIZ); put('learn', q.praise, QUIZ); put('learn', q.teach?.say, QUIZ); put('learn', q.hintSay, QUIZ); for (const c of q.choices ?? []) put('learn', c.say, QUIZ); for (const t of q.tiles ?? []) if (!/[<\p{Extended_Pictographic}]/u.test(t)) put('learn', t, QUIZ); }
for (const l of 'abcdefghijklmnopqrstuvwxyz') put('learn', l, QUIZ);
for (const t of ['Yes! You got it!', 'Not that one. Think about the story, and try again.']) put('books', t, {});
for (const st of [...STORIES, ...STORE_BOOKS]) {
  put('books', st.title, {}); if (st.word) put('books', `Yes! You got it! New word. ${st.word[0]}: ${st.word[1]}.`, {});
  for (const t of [...st.pages.map((p) => p[1]), st.q[0]]) { put('books', t.split(/\s+/).join(' ').trim(), {}, true); for (const w of t.split(/\s+/)) put('books', w.replace(/[^\w' ]/g, ''), TAP); }
}
const s = await ort.InferenceSession.create(model, { intraOpNumThreads: 1 }), run = async (tokens, style, speed) => { const r = await s.run({ tokens: new ort.Tensor('int64', tokens, [1, tokens.length]), style: new ort.Tensor('float32', style, [1, 256]), speed: new ort.Tensor('float32', [speed], [1]) }); return { audio: r.audio.data, durations: r.durations.data }; };
const vb = fs.readFileSync(path.join(root, 'public/voice/voices.bin')), sb = fs.readFileSync(path.join(root, 'public/voice/sounds.bin')), cut = (b) => b.buffer.slice(b.byteOffset, b.byteOffset + b.length), voice = new Speech(run, cut(vb), cut(sb));
for (const [name, list] of Object.entries(lists)) {
  // a line that the pack holds already is kept as it is (--all makes everything again); lines with letter sounds in them are always made again
  const file = path.join(root, `public/voice/pack-${name}`), had = !fresh && fs.existsSync(file + '.json') ? JSON.parse(fs.readFileSync(file + '.json')) : {}, bytes = Object.keys(had).length ? fs.readFileSync(file + '.bin') : null;
  const index = {}, out = []; let at = 0, n = 0, secs = 0; console.log(name, list.size);
  for (const { text, style, words } of list.values()) {
    const p = castOf(style), key = packKey(text, p.mix, p.speed), f = path.join(work, key); if (index[key]) continue;
    if (had[key] && !(await pieces(text)).some((x) => x.clip)) { if (share) continue; const [a, len, marks] = had[key], b = Buffer.from(bytes.subarray(a, a + len)); index[key] = marks ? [at, len, marks] : [at, len]; out.push(b); at += len; n++; continue; }
    if (share && num++ % all !== me) continue;
    if (!fs.existsSync(f + '.json')) {
      const parts = [], marks = []; let t = 0; for await (const g of voice.say(text, p.mix, p.speed)) { for (const [w, sec] of g.words) marks.push([w, Number((t + sec).toFixed(3))]); const gap = new Float32Array(Math.round(g.gap * 24000)); parts.push(Buffer.from(g.pcm.buffer, g.pcm.byteOffset, g.pcm.byteLength), Buffer.from(gap.buffer)); t += (g.pcm.length + gap.length) / 24000; }
      if (!parts.length) continue; const r = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'f32le', '-ar', '24000', '-ac', '1', '-i', '-', '-c:a', 'libopus', '-b:a', '32k', '-application', 'voip', '-map_metadata', '-1', f + '.ogg'], { input: Buffer.concat(parts) }); if (r.status) throw new Error(String(r.stderr)); fs.writeFileSync(f + '.json', JSON.stringify({ text, t, marks }));
    }
    const b = fs.readFileSync(f + '.ogg'), j = JSON.parse(fs.readFileSync(f + '.json')); if (share) { if (++n % 100 === 0) console.log(share, name, n); index[key] = [0, 0]; continue; }
    index[key] = words ? [at, b.length, j.marks] : [at, b.length]; out.push(b); at += b.length; secs += j.t; if (++n % 100 === 0) console.log(name, n, Math.round(secs) + ' s');
  }
  if (share) continue;
  fs.writeFileSync(path.join(root, `public/voice/pack-${name}.bin`), Buffer.concat(out)); fs.writeFileSync(path.join(root, `public/voice/pack-${name}.json`), JSON.stringify(index)); console.log(name, n, 'lines', Math.round(secs), 's', (at / 1e6).toFixed(1), 'MB');
}
process.exit();
