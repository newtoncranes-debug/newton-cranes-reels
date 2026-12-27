// One timeline, locked to the client's voiceover (audio/voiceover.wav). Text is the client's script.
// Word times: src/words.js (pauses found in the recording, words spread by syllables; tools/align.py).
// Every scene time is tied to a spoken word, so a re-timed voiceover moves the picture with it.
import { CH, DUR } from './words.js';
export { DUR };
export const T = (c, w = 0) => CH[c][w < 0 ? CH[c].length + w : w][1];          // start of word w of phrase c
export const E = c => CH[c][CH[c].length - 1][2];                                  // end of phrase c
const clean = s => s.replace(/[^\w'-]/g, '').toLowerCase();
export const Tw = (c, word) => { const i = CH[c].findIndex(x => clean(x[0]) === word.toLowerCase()); if (i < 0) throw new Error('no word ' + word + ' in ' + c); return CH[c][i][1]; };

// subtitle groups: at most 6 words, cut after punctuation where possible
const MAXW = 6;
const raw = [];
CH.forEach((ws, c) => {
  let cur = [];
  ws.forEach((w, i) => {
    cur.push(w); const left = ws.length - 1 - i;
    const punct = /[,:.!?]$/.test(w[0]);
    if (left === 0 || (cur.length >= MAXW && left >= 2) || (punct && cur.length >= 3 && left >= 3)) { raw.push({ c, words: cur }); cur = []; }
  });
});
const NOBURN = new Set([12]);                                                 // brand line is on the end card
export const GROUPS = raw.map((g, i) => {
  const next = raw[i + 1], nextStart = next ? next.words[0][1] : DUR;
  const t0 = g.words[0][1] - .06, t1 = Math.min(nextStart - .02, g.words[g.words.length - 1][2] + .8);
  return { t0, t1, noburn: NOBURN.has(g.c), words: g.words.map(([w, s, e]) => ({ w, s, e })), text: g.words.map(w => w[0]).join(' ') };
});

// ---- scene times (all from words) ----
// phrases: 0 hook, 1 welcome (title card), 2 meet the inspection, 3 wires, 4 broken, 5 wear, 6 rust, 7 kink,
// 8 crushing / birdcage, 9 inspector, 10 removed, 11 payoff, 12 brand
export const S = {
  rope0: Tw(0, 'rope'), safe: Tw(0, 'safe'),
  p1: T(1, 0),
  p2: T(2, 0), wire2: Tw(2, 'wire'),
  p3: T(3, 0), thin: Tw(3, 'thin'), wires3: Tw(3, 'wires'), twisted: Tw(3, 'twisted'),
  p4: T(4, 0), broken: Tw(4, 'broken'),
  p5: T(5, 0), wear: Tw(5, 'wear'), thinner: Tw(5, 'thinner'),
  p6: T(6, 0), rust: Tw(6, 'rust'), even: Tw(6, 'even'), inside: Tw(6, 'inside'),
  p7: T(7, 0), kink: Tw(7, 'kink'), permanent: Tw(7, 'permanent'),
  p8: T(8, 0), crushing: Tw(8, 'crushing'), strands: Tw(8, 'strands'), birdcage: Tw(8, 'birdcage'),
  p9: T(9, 0), inspector: Tw(9, 'inspector'), these: Tw(9, 'these'), limits: Tw(9, 'limits'),
  p10: T(10, 0), fails: Tw(10, 'fails'), rope10: Tw(10, 'rope'), out: Tw(10, 'out'),
  p11: T(11, 0), must: Tw(11, 'must'),
  brand: T(12, 0),
};

export const PARTS = [];
export const LISTS = [
  { id: 'check', t0: Tw(9, 'these') - .15, t1: T(10, 0) - .12, head: 'ROPE CHECK', sub: 'compare with replacement limits',
    items: ['Broken wires', 'Wear (diameter)', 'Corrosion', 'Kinks', 'Crushing', 'Birdcaging'].map((s, i) => [s, Tw(9, 'these') + i * .22]) },
];
export const CARDS = [
  { id: 'title', t0: T(1, 0) - .05, t1: E(1) + .4, y: 330, size: 84, track: '3px', title: 'EPISODE 24', sub: 'When Is a Wire Rope\nNo Longer Safe?', sub_size: 56 },
  { id: 'brand', t0: T(12, 0) - .05, t1: DUR, y: 660, size: 60, track: '3px', title: 'NEWTON CRANE INDUSTRIES', sub: 'Engineering the Movement.', sub_size: 44 },
];
