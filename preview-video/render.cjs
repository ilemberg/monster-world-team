// Usage:
//   node render.cjs stills 3,10,20      -> stills/t_003.00.jpg ...
//   node render.cjs range 0 900         -> frames/00000.jpg ... (frame indices, 30 fps)
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');
const FPS = 30;

(async () => {
  const [mode, a, b] = process.argv.slice(2);
  const browser = await chromium.launch({
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl', '--disable-gpu-vsync', '--allow-file-access-from-files'],
  });
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1.5 });
  page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') console.log('[page]', m.type(), m.text().slice(0, 300)); });
  page.on('pageerror', e => console.log('[pageerror]', String(e).slice(0, 500)));
  await page.goto('file://' + path.join(__dirname, 'index.html') + (process.env.Q ? '?q=' + process.env.Q : ''));
  await page.waitForFunction('window.ready || window.initError', null, { timeout: 120000 });
  const err = await page.evaluate('window.initError');
  if (err) { console.error('INIT ERROR', err); process.exit(1); }
  const clip = { x: 0, y: 0, width: 1280, height: 720 };
  if (process.env.CAM) await page.evaluate(c => { window.CAM = c; }, process.env.CAM.split(',').map(Number));
  const tag = process.env.TAG || 't';
  if (mode === 'stills') {
    fs.mkdirSync('stills', { recursive: true });
    for (const s of a.split(',')) {
      const t = parseFloat(s);
      const t0 = Date.now();
      await page.evaluate(tt => window.renderAt(tt), t);
      await page.screenshot({ path: `stills/${tag}_${t.toFixed(2).padStart(6, '0')}.jpg`, type: 'jpeg', quality: 88, clip });
      console.log('still', t, (Date.now() - t0) + 'ms', JSON.stringify(await page.evaluate('window.info')));
    }
  } else {
    const start = parseInt(a, 10), end = parseInt(b, 10);
    fs.mkdirSync('frames', { recursive: true });
    const t0 = Date.now();
    for (let f = start; f < end; f++) {
      await page.evaluate(tt => window.renderAt(tt), f / FPS);
      await page.screenshot({ path: `frames/${String(f).padStart(5, '0')}.jpg`, type: 'jpeg', quality: 93, clip });
      if ((f - start) % 100 === 0) console.log(`frame ${f} (${start}-${end}) ${((Date.now() - t0) / 1000).toFixed(0)}s`);
    }
    console.log(`done ${start}-${end} in ${((Date.now() - t0) / 1000).toFixed(0)}s`);
  }
  await browser.close();
})();
