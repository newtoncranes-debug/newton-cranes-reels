// One timeline, locked to the client's voiceover: every scene time is tied to a spoken word (src/words.js).
import { CH, DUR } from './words.js';
export { DUR };
export const T = (c, w = 0) => CH[c][w][1];
export const E = c => CH[c].at(-1)[2];
const clean = s => s.replace(/[^\w'-]/g, '').toLowerCase();
export const Tw = (c, word) => { const w = CH[c].find(x => clean(x[0]) === word); if (!w) throw new Error('no word ' + word + ' in ' + c); return w[1]; };
export const BRAND = T(14) - .3;
// subtitles: the script's own words; a new group starts at these words
const BREAK = { 0: ['across', 'but'], 1: ['with', 'winds'], 2: ['can'], 3: ['from', 'that'], 4: ['only'], 5: ['under', 'and', 'becomes'], 6: ['something'], 7: ['high'], 9: ['and'], 10: ['tries'], 12: ['before'] };
export const GROUPS = [];
CH.slice(0, 14).forEach((ws, c) => {
  let cur = [];
  ws.forEach((w, i) => { cur.push(w); const next = ws[i + 1]; if (!next || BREAK[c]?.includes(clean(next[0]))) { GROUPS.push({ t0: cur[0][1] - .06, end: w[2], words: cur.map(([w, s, e]) => ({ w, s, e })) }); cur = []; } });
});
GROUPS.forEach((g, i) => { g.t1 = Math.min(i + 1 < GROUPS.length ? GROUPS[i + 1].t0 : BRAND, g.end + .9); });
