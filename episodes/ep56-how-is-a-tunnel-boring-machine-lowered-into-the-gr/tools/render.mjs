// Own render harness: serves the film folder (+ /node_modules), drives headless Chrome, pipes JPEG frames to ffmpeg.
// node render.mjs <filmDir> stills <t> [t...] --out dir
// node render.mjs <filmDir> layout   (texts on top of each other, of the crane or cut off)
// node render.mjs <filmDir> video --fps 60 --workers 4 --out file.mp4 [--from a --to b]
import http from 'http'; import fs from 'fs'; import path from 'path'; import { spawn } from 'child_process';
import { chromium } from 'playwright-core'; import { fileURLToPath } from 'url';
const HERE = path.dirname(fileURLToPath(import.meta.url)); // also right on Windows
const args = process.argv.slice(2); const film = path.resolve(args[0]), mode = args[1];
const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const W = 1080, H = 1920, Q = opt('--q', 'ssaa=1');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.png': 'image/png', '.ttf': 'font/ttf', '.json': 'application/json', '.jpg': 'image/jpeg' };
const srv = http.createServer((req, res) => {
  const u = decodeURIComponent(req.url.split('?')[0]);
  const base = u.startsWith('/node_modules/') ? HERE : film;
  const f = path.join(base, u === '/' ? 'index.html' : u);
  if (!f.startsWith(base) || !fs.existsSync(f)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res);
});
await new Promise(r => srv.listen(0, '127.0.0.1', r)); const port = srv.address().port;
async function open() {
  const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: [...(process.env.SOFTWARE_GL ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] : []), '--ignore-gpu-blocklist', '--font-render-hinting=none', '--force-color-profile=srgb'] });
  const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
  page.on('pageerror', e => { console.error('PAGE ERROR', e.message); process.exit(1); });
  page.on('console', m => { if (m.type() === 'error') console.error('console:', m.text()); });
  await page.goto(`http://127.0.0.1:${port}/index.html?${Q}`, { timeout: 120000 }); // 4 Chromes on software GL can take >30 s to load
  await page.waitForFunction(() => window.READY === true, null, { timeout: 120000 });
  return { browser, page };
}
if (mode === 'stills') {
  const out = opt('--out', path.join(film, 'stills')); fs.mkdirSync(out, { recursive: true });
  const ts = args.slice(2).filter((a, i, A) => !a.startsWith('--') && !(A[i - 1] || '').startsWith('--'));
  const { browser, page } = await open();
  for (const t of ts) { const t0 = Date.now(); await page.evaluate(t => window.render(t), +t); await page.screenshot({ path: path.join(out, `t_${t}.jpg`), type: 'jpeg', quality: 90 }); console.log(t, Date.now() - t0, 'ms'); }
  await browser.close();
} else if (mode === 'layout') {
  // Every text of the film against what is behind it: draws each moment without its texts and looks at the picture where they stand.
  // Reports a text on another text, at the edge of the picture, or on the crane, steel, a rope, a line or concrete. Exit code 1 = problems.
  const { browser, page } = await open(), STEP = process.env.SOFTWARE_GL ? 1 : .25;   // a picture takes seconds without a graphics card
  const found = await page.evaluate(async STEP => {
    const P = CanvasRenderingContext2D.prototype, ov = document.getElementById('ov'), fill = P.fillText, stroke = P.strokeText; let T = [];
    P.fillText = function (s, x, y, m) {
      if (this.canvas !== ov) return fill.call(this, ...[s, x, y, m].slice(0, m === undefined ? 3 : 4));
      if (!String(s).trim() || this.globalAlpha < .5) return;
      const q = this.measureText(String(s).trimEnd()), M = this.getTransform(), c = [[x - q.actualBoundingBoxLeft, y - q.actualBoundingBoxAscent], [x + q.actualBoundingBoxRight, y + q.actualBoundingBoxDescent]].map(([a, b]) => [M.a * a + M.c * b + M.e, M.b * a + M.d * b + M.f]);
      const b = [Math.min(c[0][0], c[1][0]), Math.min(c[0][1], c[1][1]), Math.max(c[0][0], c[1][0]), Math.max(c[0][1], c[1][1])], white = /^#f{3,6}$/i.test(this.fillStyle);
      if (!T.some(o => o.s === String(s) && Math.abs(o.b[0] - b[0]) < 4 && Math.abs(o.b[1] - b[1]) < 4)) T.push({ s: String(s), b, white });
    };
    P.strokeText = function (...a) { if (this.canvas !== ov) return stroke.apply(this, a); };
    const k = .5, cv = document.createElement('canvas'); cv.width = 1080 * k; cv.height = 1920 * k; const g = cv.getContext('2d', { willReadFrequently: true }), gl = document.querySelector('#stage canvas'), runs = new Map(), out = [];
    const end = r => { if (r.n > 1 || STEP === 1) out.push(r); };                      // .25 s alone is a fade or a cut, not a problem
    for (let i = 0; i * STEP <= window.DUR; i++) {
      const t = i * STEP, now = []; T = []; window.render(t); g.drawImage(gl, 0, 0, cv.width, cv.height); g.drawImage(ov, 0, 0, cv.width, cv.height);   // same task as the render, or the picture is gone
      T.forEach((o, n) => {
        const [x0, y0, x1, y1] = o.b;
        if (x0 < 20 || x1 > 1060 || y0 < 20 || y1 > 1900) now.push([o.s, 'is cut off or too close to the edge', 1]);
        for (const p of T.slice(n + 1)) { const w = Math.min(x1, p.b[2]) - Math.max(x0, p.b[0]), h = Math.min(y1, p.b[3]) - Math.max(y0, p.b[1]); if (w > 4 && h > 4) now.push([o.s, `runs into the text "${p.s.trim()}"`, 1]); }
        if (o.white) return;                                                     // the spoken word in its red box
        const X = Math.max(0, Math.floor(x0 * k)), Y = Math.max(0, Math.floor(y0 * k)), w = Math.min(cv.width, Math.ceil(x1 * k)) - X, h = Math.min(cv.height, Math.ceil(y1 * k)) - Y; if (w < 1 || h < 1) return;
        const d = g.getImageData(X, Y, w, h).data; let bad = 0; for (let j = 0; j < d.length; j += 4) { const a = Math.max(d[j], d[j + 1], d[j + 2]), b = Math.min(d[j], d[j + 1], d[j + 2]); if (a < 165 || a - b > 75) bad++; }   // dark or strongly coloured: not sky, ground, soil or a white model
        if (bad / (w * h) > .04) now.push([o.s, 'stands on the crane, steel, a rope, a line or concrete', bad / (w * h)]);
      });
      const keys = new Set(); for (const [s, why, v] of now) { const key = s.replace(/[\d.]+/g, '#') + why.replace(/[\d.]+/g, '#'); keys.add(key); const r = runs.get(key); if (r) { r.to = t; if (!r.seen || r.seen !== t) r.n++; r.seen = t; r.v = Math.max(r.v, v); } else runs.set(key, { s: s.trim(), why, from: t, to: t, seen: t, n: 1, v }); }
      for (const [key, r] of runs) if (!keys.has(key)) { end(r); runs.delete(key); }
      if (i % 20 === 0) await new Promise(r => setTimeout(r));
    }
    runs.forEach(end); return out.sort((a, b) => a.from - b.from);
  }, STEP);
  for (const r of found) console.log(`${r.from.toFixed(2)}-${r.to.toFixed(2)} s: "${r.s}" ${r.why}${r.v < 1 ? ` (${Math.round(r.v * 100)}% of it)` : ''}`);
  console.log(found.length ? `${found.length} layout problems` : 'layout ok'); await browser.close(); srv.close(); process.exit(found.length ? 1 : 0);
} else if (mode === 'events') {
  const { browser, page } = await open();
  const d = await page.evaluate(() => ({ dur: window.DUR, ev: window.EV }));
  fs.writeFileSync(path.join(film, 'events.json'), JSON.stringify(d)); console.log('events', d.ev.length, 'dur', d.dur);
  await browser.close();
} else {
  const FPS = +opt('--fps', 60), WK = +opt('--workers', 4), out = path.resolve(opt('--out', path.join(film, 'out', 'video.mp4')));
  const FF = opt('--ffmpeg', 'ffmpeg');
  const probe = await open(); const DUR = await probe.page.evaluate(() => window.DUR); await probe.browser.close();
  const a0 = Math.round(+opt('--from', 0) * FPS), a1 = Math.round(+opt('--to', DUR) * FPS), per = Math.ceil((a1 - a0) / WK);
  const segDir = out + '.segs'; fs.mkdirSync(segDir, { recursive: true }); const T0 = Date.now();
  await Promise.all([...Array(WK)].map(async (_, w) => {
    const a = a0 + w * per, b = Math.min(a1, a + per); if (a >= b) return;
    const segF = path.join(segDir, `seg_${w}.mp4`);
    const ff = spawn(FF, ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-preset', 'medium', '-crf', '10', '-pix_fmt', 'yuv420p', segF], { stdio: ['pipe', 'inherit', 'inherit'] });
    const { browser, page } = await open();
    for (let f = a; f < b; f++) {
      await page.evaluate(t => window.render(t), f / FPS);
      const buf = await page.screenshot({ type: 'jpeg', quality: 100, timeout: 120000 });
      if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
      if ((f - a) % 60 === 0) console.log(`w${w} ${f - a}/${b - a} ${Math.round((Date.now() - T0) / 1000)}s`);
    }
    ff.stdin.end(); await new Promise(r => ff.on('close', r)); await browser.close();
  }));
  const list = path.join(segDir, 'list.txt');
  fs.writeFileSync(list, [...Array(WK)].map((_, w) => `file 'seg_${w}.mp4'`).filter((_, w) => fs.existsSync(path.join(segDir, `seg_${w}.mp4`))).join('\n'));
  await new Promise(r => spawn(FF, ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', list, '-c', 'copy', out], { stdio: 'inherit' }).on('close', r));
  fs.rmSync(segDir, { recursive: true, force: true }); console.log('done', out, Math.round((Date.now() - T0) / 1000) + 's');
}
srv.close(); process.exit(0);
