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
const NOBURN = new Set([11]);                                                    // brand line is on the end card
export const GROUPS = raw.map((g, i) => {
  const next = raw[i + 1], nextStart = next ? next.words[0][1] : DUR;
  const t0 = g.words[0][1] - .06, t1 = Math.min(nextStart - .02, g.words[g.words.length - 1][2] + .8);
  return { t0, t1, noburn: NOBURN.has(g.c), words: g.words.map(([w, s, e]) => ({ w, s, e })), text: g.words.map(w => w[0]).join(' ') };
});

// ---- scene times (all from words) ----
// phrases: 0 hook (why a gearbox?), 1 welcome (title card), 2 let's understand the difference, 3 the electric motor, 4 it converts electrical energy to rotation,
// 5 motors rotate too fast, 6 the gearbox comes in, 7 reduces speed, increases torque, 8 think of it this way, 9 motor creates, gearbox adjusts (hoisting / travelling),
// 10 together, 11 brand
export const S = {
  a0: T(0, 0), motor0: Tw(0, 'motor'), crane0: Tw(0, 'crane'), gearbox0: Tw(0, 'gearbox'), e0: E(0),
  welcome: T(1, 0), e1: E(1),
  p2: T(2, 0), diff: Tw(2, 'difference'), e2: E(2),
  p3: T(3, 0), electric: Tw(3, 'electric'), e3: E(3),
  p4: T(4, 0), electrical: Tw(4, 'electrical'), mech: Tw(4, 'mechanical'), producing: Tw(4, 'producing'), drive: Tw(4, 'drive'), e4: E(4),
  p5: T(5, 0), fast: Tw(5, 'fast'), e5: E(5),
  p6: T(6, 0), gearbox6: Tw(6, 'gearbox'), comes: Tw(6, 'comes'), e6: E(6),
  p7: T(7, 0), reduces: Tw(7, 'reduces'), speed: Tw(7, 'speed'), increases: Tw(7, 'increases'), torque7: Tw(7, 'torque'), e7: E(7),
  p8: T(8, 0), e8: E(8),
  p9: T(9, 0), motor9: Tw(9, 'motor'), rot9: Tw(9, 'rotation'), gear9: Tw(9, 'gearbox'), lifting: Tw(9, 'lifting'), travelling: Tw(9, 'travelling'), e9: E(9),
  p10: T(10, 0), heavy: Tw(10, 'heavy'), controlled: Tw(10, 'controlled'), e10: E(10),
  brand: T(11, 0),
};

export const PARTS = [];
export const LISTS = [];
export const CARDS = [
  { id: 'ep', t0: T(1, 0) - .05, t1: E(1) + .3, y: 300, size: 84, track: '3px', title: 'EPISODE 18', sub: "Motor vs Gearbox | What's the Difference?\nCrane Engineering Explained", sub_size: 42 },
  { id: 'brand', t0: T(11, 0) - .05, t1: DUR, y: 560, size: 60, track: '3px', title: 'NEWTON CRANE INDUSTRIES', sub: 'Engineering the Movement.', sub_size: 44 },
];
