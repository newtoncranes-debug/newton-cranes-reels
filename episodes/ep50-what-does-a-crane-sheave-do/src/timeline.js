// One timeline, locked to the client's voiceover (pauses added by tools/retime.py): scene times are tied to spoken words.
import { CH, DUR } from './words.js';
export { DUR };
export const T = (c, w = 0) => CH[c][w][1];
export const E = c => CH[c].at(-1)[2];
const clean = s => s.replace(/[^\w'-]/g, '').toLowerCase();
export const Tw = (c, word) => { const w = CH[c].find(x => clean(x[0]) === word); if (!w) throw new Error('no word ' + word + ' in ' + c); return w[1]; };
export const BRAND = T(10) - .3;
// subtitles: the script's own words; a new group starts at these words
const BREAK = { 0: ['on', 'so', 'small'], 1: ['that'], 2: ['hold'], 3: ['only'], 4: ['pulling'], 5: ['about'], 6: ['and'], 7: ['bends', 'and'], 8: ['to', 'the', 'four'], 9: ['more'] };
export const GROUPS = [];
CH.slice(0, 10).forEach((ws, c) => {
  let cur = [];
  ws.forEach((w, i) => { cur.push(w); const n = ws[i + 1]; if (!n || (BREAK[c]?.includes(clean(n[0])) && cur.length > 1)) { GROUPS.push({ t0: cur[0][1] - .06, end: w[2], words: cur.map(([w, s, e]) => ({ w, s, e })) }); cur = []; } });
});
GROUPS.forEach((g, i) => { g.t1 = Math.min(i + 1 < GROUPS.length ? GROUPS[i + 1].t0 : BRAND, g.end + .9); });
GROUPS[0].t0 = 0; GROUPS[0].words[0].s = .03;   // nothing of the first caption on frame 0, which must equal the last frame
