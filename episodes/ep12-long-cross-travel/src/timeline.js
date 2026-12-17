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
const NOBURN = new Set([9, 10]);                                                  // brand line is on the end card
export const GROUPS = raw.map((g, i) => {
  const next = raw[i + 1], nextStart = next ? next.words[0][1] : DUR;
  const t0 = g.words[0][1] - .06, t1 = Math.min(nextStart - .02, g.words[g.words.length - 1][2] + .8);
  return { t0, t1, noburn: NOBURN.has(g.c), words: g.words.map(([w, s, e]) => ({ w, s, e })), text: g.words.map(w => w[0]).join(' ') };
});

// ---- scene times (all from words) ----
// phrases: 0 hook question, 1 welcome, 2 let's understand, 3 first long travel, 4 entire crane moves, 5 next cross travel, 6 trolley moves,
// 7 together ... working area, 8 that's how, 9-10 brand
export const S = {
  two: Tw(0, 'two'), dirs: Tw(0, 'directions'),
  welcome: T(1, 0), lets: T(2, 0),
  first: T(3, 0), lt: Tw(3, 'long'),
  ent: T(4, 0), crane: Tw(4, 'crane'), moves: Tw(4, 'moves'), fwd: Tw(4, 'forward'), back: Tw(4, 'backward'), rails: Tw(4, 'rails'), e4: E(4),
  next: T(5, 0), ct: Tw(5, 'cross'),
  trol: Tw(6, 'trolley'), side: Tw(6, 'sideways'), across: Tw(6, 'across'), girder: Tw(6, 'girder'), e6: E(6),
  tog: T(7, 0), hook: Tw(7, 'hook'), anywhere: Tw(7, 'anywhere'), area: Tw(7, 'working'), e7: E(7),
  thats: T(8, 0), loads: Tw(8, 'loads'), e8: E(8),
  brand: T(9, 0),
};

export const PARTS = [];
export const LISTS = [];
export const CARDS = [
  { id: 'ep', t0: T(1, 0) - .05, t1: E(1) + .3, y: 300, size: 84, track: '3px', title: 'EPISODE 12', sub: 'What Is the Difference Between\nLong Travel and Cross Travel?', sub_size: 42 },
  { id: 'brand', t0: T(9, 0) - .05, t1: DUR, y: 560, size: 60, track: '3px', title: 'NEWTON CRANE INDUSTRIES', sub: 'Engineering the Movement.', sub_size: 44 },
];
