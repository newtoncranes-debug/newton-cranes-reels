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
const NOBURN = new Set([14]);                                                 // brand line is on the end card
export const GROUPS = raw.map((g, i) => {
  const next = raw[i + 1], nextStart = next ? next.words[0][1] : DUR;
  const t0 = g.words[0][1] - .06, t1 = Math.min(nextStart - .02, g.words[g.words.length - 1][2] + .8);
  return { t0, t1, noburn: NOBURN.has(g.c), words: g.words.map(([w, s, e]) => ({ w, s, e })), text: g.words.map(w => w[0]).join(' ') };
});

// ---- scene times (all from words) ----
// phrases: 0 hook, 1 meet the crane (title card), 2 check the load, 3 cargo + gear, 4 15 t, 5 runway, 6 bridge/trolley/hoist,
// 7 load test, 8 secure + centre, 9 slings + small lift, 10 lift, 11 travel, 12 lower, 13 payoff, 14 brand
export const S = {
  a0: T(0, 0), train: Tw(0, 'train'), how: Tw(0, 'how'),
  p1: T(1, 0), eot: Tw(1, 'eot'),
  p2: T(2, 0), weight: Tw(2, 'weight'), size: Tw(2, 'size'), lifting2: Tw(2, 'lifting'),
  p3: T(3, 0), cargo: Tw(3, 'cargo'), plus: Tw(3, 'plus'), gear3: Tw(3, 'gear'),
  p4: T(4, 0), fifteen: Tw(4, 'fifteen'),
  p5: T(5, 0), build: Tw(5, 'build'), runway: Tw(5, 'runway'), rails: Tw(5, 'rails'), track5: Tw(5, 'track'), storage: Tw(5, 'storage'),
  p6: T(6, 0), mount: Tw(6, 'mount'), bridge6: Tw(6, 'bridge'), trolley6: Tw(6, 'trolley'), hoist6: Tw(6, 'hoist'),
  p7: T(7, 0), real: Tw(7, 'real'), tested: Tw(7, 'tested'),
  p8: T(8, 0), secure: Tw(8, 'secure'), wagon8: Tw(8, 'wagon'), bring: Tw(8, 'bring'), centre: Tw(8, 'centre'),
  p9: T(9, 0), attach: Tw(9, 'attach'), slings: Tw(9, 'slings'), lift9: Tw(9, 'lift'),
  p10: T(10, 0), up: Tw(10, 'up'), nobody: Tw(10, 'nobody'),
  p11: T(11, 0), trolley11: Tw(11, 'trolley'), bridge11: Tw(11, 'bridge'), across: Tw(11, 'across'),
  p12: T(12, 0), supports: Tw(12, 'supports'),
  p13: T(13, 0), one: Tw(13, 'one'), done: Tw(13, 'done'),
  brand: T(14, 0),
};

export const PARTS = [];
export const LISTS = [];
export const CARDS = [
  { id: 'title', t0: T(1, 0) - .05, t1: E(1) + .65, y: 330, size: 80, track: '1px', title: 'How Do You Unload\n10 Tonnes\nFrom a Train?', sub: '', sub_size: 46 },
  { id: 'brand', t0: T(14, 0) - .05, t1: DUR, y: 660, size: 60, track: '3px', title: 'NEWTON CRANE INDUSTRIES', sub: 'Engineering the Movement.', sub_size: 44 },
];
