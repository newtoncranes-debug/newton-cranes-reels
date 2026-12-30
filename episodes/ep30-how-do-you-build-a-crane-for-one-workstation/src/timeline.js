// One timeline, locked to the client's voiceover: every scene time is tied to a spoken word (src/words.js).
import { CH, DUR } from './words.js';
export { DUR };
export const T = (c, w = 0) => CH[c][w][1];
export const E = c => CH[c].at(-1)[2];
const clean = s => s.replace(/[^\w'-]/g, '').toLowerCase();
export const Tw = (c, word) => { const w = CH[c].find(x => clean(x[0]) === word); if (!w) throw new Error('no word ' + word + ' in ' + c); return w[1]; };
export const BRAND = T(14) - .3;
// subtitles: the script's own words; BREAK lists the word positions (per phrase) where a new group starts
const BREAK = { 0: [6, 10], 1: [6], 2: [5], 3: [5], 5: [4, 8], 6: [6], 7: [5, 9], 8: [5], 9: [6], 10: [5], 12: [5] };
export const GROUPS = [];
CH.slice(0, 14).forEach((ws, c) => {
  let cur = [];
  ws.forEach((w, i) => { cur.push(w); if (i === ws.length - 1 || BREAK[c]?.includes(i + 1)) { GROUPS.push({ t0: cur[0][1] - .06, end: w[2], words: cur.map(([w, s, e]) => ({ w, s, e })) }); cur = []; } });
});
GROUPS.forEach((g, i) => { g.t1 = Math.min(i + 1 < GROUPS.length ? GROUPS[i + 1].t0 : BRAND, g.end + .9); });
