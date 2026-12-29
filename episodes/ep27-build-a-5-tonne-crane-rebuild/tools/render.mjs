// Own render harness: serves the film folder (+ /node_modules), drives headless Chrome, pipes JPEG frames to ffmpeg.
// node render.mjs <filmDir> stills <t> [t...] --out dir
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
