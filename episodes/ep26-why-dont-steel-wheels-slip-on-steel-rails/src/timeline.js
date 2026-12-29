// One timeline, locked to the client's voiceover: every scene time is tied to a spoken word (src/words.js).
import { CH, DUR } from './words.js';
export { DUR };
export const T = (c, w = 0) => CH[c][w][1];
const clean = s => s.replace(/[^\w'-]/g, '').toLowerCase();
export const Tw = (c, word) => { const w = CH[c].find(x => clean(x[0]) === word); if (!w) throw new Error('no word ' + word + ' in ' + c); return w[1]; };

// scenes: start time, two-tone headline ([text, red?])
export const SC = [
  { id: 'hook', t0: 0, title: [["Why don't "], ['steel wheels', 1], [' slip?']] },
  { id: 'ep', t0: T(1) - .2, title: [['Episode 26: ', 1], ['wheel grip']] },
  { id: 'meet', t0: T(2) - .2, title: [['The '], ['drive wheels', 1]] },
  { id: 'push', t0: Tw(3, 'friction') - .1, title: [['Friction', 1], [' pushes it forward']] },
  { id: 'weight', t0: T(4) - .2, title: [['Weight', 1], [' presses down']] },
  { id: 'grip', t0: T(5) - .3, title: [['More weight, '], ['more grip', 1]] },
  { id: 'roll', t0: T(6) - .3, title: [['Rolling takes '], ['little force', 1]] },
  { id: 'start', t0: T(7) - .3, title: [['Starting', 1], [' and '], ['stopping', 1]] },
  { id: 'oil', t0: T(9) - .7, title: [['Oil or water', 1], [' cuts grip']] },
  { id: 'clean', t0: T(10) - .2, title: [['Clean rails', 1], [' matter']] },
  { id: 'wide', t0: T(11) - .4, title: [['Steel wheels '], ['grip', 1], [' steel rails']] },
];
export const BRAND = T(12) - .3;

// captions: the script's own words, at most 6 at a time where the sentence allows; a new group starts at these words
const BREAK = { 0: ['on', 'so'], 1: ['of', 'where', 'how', 'and', 'engineering'], 3: ['and', 'pushes'], 4: ['presses'], 5: ['means'], 6: ['only'], 7: ['starting'], 8: ['and'], 9: ['reduces', 'and'], 11: ['grip'] };
export const GROUPS = [];
CH.slice(0, 12).forEach((ws, c) => {
  let cur = [];
  ws.forEach((w, i) => {
    cur.push(w); const next = ws[i + 1];
    if (!next || BREAK[c]?.includes(clean(next[0]))) {
      GROUPS.push({ t0: cur[0][1] - .06, end: w[2], words: cur.map(([w, s, e]) => ({ w, s, e })) }); cur = [];
    }
  });
});
GROUPS.forEach((g, i) => { g.t1 = Math.min(i + 1 < GROUPS.length ? GROUPS[i + 1].t0 : BRAND, g.end + .9); });
