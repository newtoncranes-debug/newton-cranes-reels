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
const NOBURN = new Set([11]);                                                 // brand line is on the end card
export const GROUPS = raw.map((g, i) => {
  const next = raw[i + 1], nextStart = next ? next.words[0][1] : DUR;
  const t0 = g.words[0][1] - .06, t1 = Math.min(nextStart - .02, g.words[g.words.length - 1][2] + .8);
  return { t0, t1, noburn: NOBURN.has(g.c), words: g.words.map(([w, s, e]) => ({ w, s, e })), text: g.words.map(w => w[0]).join(' ') };
});

// ---- scene times (all from words) ----
// phrases: 0 hook, 1 welcome (title card), 2 meet the jib crane, 3 arm = jib, 4 pillar or wall, 5 hoist runs along the arm,
// 6 arm swings, 7 area covered, 8 lift and place, 9 overhead crane free, 10 payoff, 11 brand
export const S = {
  a0: T(0, 0), one: Tw(0, 'one'), e0: E(0),
  welcome: T(1, 0), e1: E(1),
  p2: T(2, 0), jib2: Tw(2, 'jib'),
  p3: T(3, 0), arm3: Tw(3, 'arm'), e3: E(3),
  p4: T(4, 0), supported: Tw(4, 'supported'), pillar: Tw(4, 'pillar'), or4: Tw(4, 'or'), wall4: Tw(4, 'wall'),
  p5: T(5, 0), hoist5: Tw(5, 'hoist'), closer: Tw(5, 'closer'), farther: Tw(5, 'farther'), e5: E(5),
  p6: T(6, 0), swings: Tw(6, 'swings'), pivot: Tw(6, 'pivot'), e6: E(6),
  p7: T(7, 0), cover: Tw(7, 'cover'), semi: Tw(7, 'semicircle'), circle: Tw(7, 'circle'), around: Tw(7, 'around'),
  p8: T(8, 0), lifts: Tw(8, 'lifts'), operator: Tw(8, 'operator'), guides: Tw(8, 'guides'), place: Tw(8, 'place'), e8: E(8),
  p9: T(9, 0), free: Tw(9, 'free'), e9: E(9),
  p10: T(10, 0),
  brand: T(11, 0),
};

export const PARTS = [];
export const LISTS = [];
export const CARDS = [
  { id: 'ep', t0: T(1, 0) - .05, t1: E(1) + .2, y: 330, size: 84, track: '3px', title: 'EPISODE 23', sub: 'How Can One Workstation\nHave Its Own Crane?\nJib Crane Explained', sub_size: 46 },
  { id: 'brand', t0: T(11, 0) - .05, t1: DUR, y: 660, size: 60, track: '3px', title: 'NEWTON CRANE INDUSTRIES', sub: 'Engineering the Movement.', sub_size: 44 },
];
