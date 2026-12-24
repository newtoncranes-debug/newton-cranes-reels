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
const NOBURN = new Set([10]);                                                 // brand line is on the end card
export const GROUPS = raw.map((g, i) => {
  const next = raw[i + 1], nextStart = next ? next.words[0][1] : DUR;
  const t0 = g.words[0][1] - .06, t1 = Math.min(nextStart - .02, g.words[g.words.length - 1][2] + .8);
  return { t0, t1, noburn: NOBURN.has(g.c), words: g.words.map(([w, s, e]) => ({ w, s, e })), text: g.words.map(w => w[0]).join(' ') };
});

// ---- scene times (all from words) ----
// phrases: 0 hook (why no twist?), 1 welcome (title card), 2 secret in the hook block, 3 hook not fixed, 4 thrust bearing,
// 5 bearing carries the load, 6 load turns / ropes steady, 7 spaced rope parts, 8 rotation-resistant rope, 9 payoff, 10 brand
export const S = {
  a0: T(0, 0), turn0: Tw(0, 'turn'), why: Tw(0, 'why'), twist: Tw(0, 'twist'),
  welcome: T(1, 0), e1: E(1),
  p2: T(2, 0), inside: Tw(2, 'inside'),
  p3: T(3, 0), hook3: Tw(3, 'hook'), not3: Tw(3, 'not'), fixed: Tw(3, 'fixed'), rigidly: Tw(3, 'rigidly'), block3: Tw(3, 'block'), e3: E(3),
  p4: T(4, 0), thrust: Tw(4, 'thrust'), e4: E(4),
  bearing5: Tw(5, 'bearing'), carries: Tw(5, 'carries'), weight5: Tw(5, 'weight'), load5: Tw(5, 'load'), letting: Tw(5, 'letting'), e5: E(5),
  p6: T(6, 0), load6: Tw(6, 'load'), rotate: Tw(6, 'rotate'), block6: Tw(6, 'block'), ropes6: Tw(6, 'ropes'), e6: E(6),
  p7: T(7, 0), parts7: Tw(7, 'parts'), apart: Tw(7, 'apart'), helps: Tw(7, 'helps'), e7: E(7),
  p8: T(8, 0), special: Tw(8, 'special'), rotres: Tw(8, 'rotation-resistant'), wire8: Tw(8, 'wire'),
  p9: T(9, 0), turning9: Tw(9, 'turning'), e9: E(9),
  brand: T(10, 0),
};

export const PARTS = [];
export const LISTS = [];
export const CARDS = [
  { id: 'ep', t0: T(1, 0) - .05, t1: E(1) + .3, y: 330, size: 84, track: '3px', title: 'EPISODE 22', sub: "Why Doesn't a Crane Load\nTwist the Rope?\nSwivel Hook Explained", sub_size: 46 },
  { id: 'brand', t0: T(10, 0) - .05, t1: DUR, y: 660, size: 60, track: '3px', title: 'NEWTON CRANE INDUSTRIES', sub: 'Engineering the Movement.', sub_size: 44 },
];
