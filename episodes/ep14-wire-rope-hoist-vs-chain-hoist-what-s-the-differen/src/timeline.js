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
const NOBURN = new Set([10]);                                                    // brand line is on the end card
export const GROUPS = raw.map((g, i) => {
  const next = raw[i + 1], nextStart = next ? next.words[0][1] : DUR;
  const t0 = g.words[0][1] - .06, t1 = Math.min(nextStart - .02, g.words[g.words.length - 1][2] + .8);
  return { t0, t1, noburn: NOBURN.has(g.c), words: g.words.map(([w, s, e]) => ({ w, s, e })), text: g.words.map(w => w[0]).join(' ') };
});

// ---- scene times (all from words) ----
// phrases: 0 hook (wire rope or chain), 1 welcome (title card), 2 compare two lifting systems, 3 first: wire rope hoist, 4 steel wire rope on a rotating drum,
// 5 next: chain hoist, 6 load chain through a lifting mechanism, 7 wire rope hoists: EOT cranes, longer heights, higher capacities,
// 8 chain hoists: compact, workshops, lighter duty, 9 both have advantages, 10 brand
export const S = {
  a0: T(0, 0), wire0: Tw(0, 'wire'), chain0: Tw(0, 'chain'), e0: E(0),
  welcome: T(1, 0), e1: E(1),
  cmp: T(2, 0), two: Tw(2, 'two'), e2: E(2),
  first: T(3, 0), wrh: Tw(3, 'wire'), hoist: Tw(3, 'hoist'), e3: E(3),
  p4: T(4, 0), steel: Tw(4, 'steel'), wound: Tw(4, 'wound'), rot: Tw(4, 'rotating'), drum: Tw(4, 'drum'), lift: Tw(4, 'lift'), lower: Tw(4, 'lower'), e4: E(4),
  next: T(5, 0), chn: Tw(5, 'chain'), e5: E(5),
  p6: T(6, 0), lchain: Tw(6, 'load'), passes: Tw(6, 'passes'), lifting: Tw(6, 'lifting'), e6: E(6),
  p7: T(7, 0), eot: Tw(7, 'eot'), longer: Tw(7, 'longer'), heights: Tw(7, 'heights'), higher: Tw(7, 'higher'), e7: E(7),
  p8: T(8, 0), compact: Tw(8, 'compact'), workshops: Tw(8, 'workshops'), lighter: Tw(8, 'lighter-duty'), e8: E(8),
  p9: T(9, 0), adv: Tw(9, 'advantages'), dep: Tw(9, 'depending'), e9: E(9),
  brand: T(10, 0),
};

export const PARTS = [];
export const LISTS = [];
export const CARDS = [
  { id: 'ep', t0: T(1, 0) - .05, t1: E(1) + .3, y: 300, size: 84, track: '3px', title: 'EPISODE 14', sub: 'Wire Rope Hoist vs Chain Hoist\nWhat\'s the Difference?', sub_size: 42 },
  { id: 'brand', t0: T(10, 0) - .05, t1: DUR, y: 560, size: 60, track: '3px', title: 'NEWTON CRANE INDUSTRIES', sub: 'Engineering the Movement.', sub_size: 44 },
];
