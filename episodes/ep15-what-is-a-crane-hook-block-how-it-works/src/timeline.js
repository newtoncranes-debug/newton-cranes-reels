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
const NOBURN = new Set([9]);                                                     // brand line is on the end card
export const GROUPS = raw.map((g, i) => {
  const next = raw[i + 1], nextStart = next ? next.words[0][1] : DUR;
  const t0 = g.words[0][1] - .06, t1 = Math.min(nextStart - .02, g.words[g.words.length - 1][2] + .8);
  return { t0, t1, noburn: NOBURN.has(g.c), words: g.words.map(([w, s, e]) => ({ w, s, e })), text: g.words.map(w => w[0]).join(' ') };
});

// ---- scene times (all from words) ----
// phrases: 0 hook (how does a crane hold tons), 1 welcome (title card), 2 meet the hook block, 3 assembly at the bottom of the hoisting system,
// 4 hook, sheaves, housing, safety components (exploded), 5 rope around the sheaves, block lifts / lowers, 6 hook connects load, rope sections share it,
// 7 designed and inspected, 8 payoff, 9 brand
export const S = {
  a0: T(0, 0), crane0: Tw(0, 'crane'), holds: Tw(0, 'holds'), tons: Tw(0, 'tons'), e0: E(0),
  welcome: T(1, 0), e1: E(1),
  meet: T(2, 0), hookw: Tw(2, 'hook'), block: Tw(2, 'block'), e2: E(2),
  p3: T(3, 0), assembly: Tw(3, 'assembly'), bottom: Tw(3, 'bottom'), hoisting: Tw(3, 'hoisting'), e3: E(3),
  p4: T(4, 0), consists: Tw(4, 'consists'), lhook: Tw(4, 'lifting'), pulley: Tw(4, 'pulley'), housing: Tw(4, 'housing'), safety: Tw(4, 'safety'), e4: E(4),
  p5: T(5, 0), wire: Tw(5, 'wire'), passes: Tw(5, 'passes'), sheaves: Tw(5, 'sheaves'), supporting: Tw(5, 'supporting'), lifts: Tw(5, 'lifts'), lowers: Tw(5, 'lowers'), e5: E(5),
  p6: T(6, 0), conn: Tw(6, 'connection'), load: Tw(6, 'load'), pulley6: Tw(6, 'pulley'), distribute: Tw(6, 'distribute'), multiple: Tw(6, 'multiple'), e6: E(6),
  p7: T(7, 0), designed: Tw(7, 'designed'), inspected: Tw(7, 'inspected'), safe: Tw(7, 'safe'), e7: E(7),
  p8: T(8, 0), e8: E(8),
  brand: T(9, 0),
};

export const PARTS = [];
export const LISTS = [];
export const CARDS = [
  { id: 'ep', t0: T(1, 0) - .05, t1: E(1) + .3, y: 300, size: 84, track: '3px', title: 'EPISODE 15', sub: 'What Is a Crane Hook Block?\nHow It Works', sub_size: 42 },
  { id: 'brand', t0: T(9, 0) - .05, t1: DUR, y: 560, size: 60, track: '3px', title: 'NEWTON CRANE INDUSTRIES', sub: 'Engineering the Movement.', sub_size: 44 },
];
