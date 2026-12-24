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
const NOBURN = new Set([11]);                                                   // brand line is on the end card
export const GROUPS = raw.map((g, i) => {
  const next = raw[i + 1], nextStart = next ? next.words[0][1] : DUR;
  const t0 = g.words[0][1] - .06, t1 = Math.min(nextStart - .02, g.words[g.words.length - 1][2] + .8);
  return { t0, t1, noburn: NOBURN.has(g.c), words: g.words.map(([w, s, e]) => ({ w, s, e })), text: g.words.map(w => w[0]).join(' ') };
});

// ---- scene times (all from words) ----
// phrases: 0 hook (where does the rope go?), 1 welcome (title card), 2 meet the rope drum, 3 cylinder in the hoist, 4 motor + gearbox,
// 5 winds on, 6 pays out, 7 spiral grooves, 8 turns stay on the drum, 9 brake, 10 payoff, 11 brand
export const S = {
  a0: T(0, 0), wire0: Tw(0, 'wire'), e0: E(0),
  welcome: T(1, 0), e1: E(1),
  p2: T(2, 0),
  p3: T(3, 0), cylinder: Tw(3, 'cylinder'), inside: Tw(3, 'inside'), hoist3: Tw(3, 'hoist'), stores: Tw(3, 'stores'), wire3: Tw(3, 'wire'), e3: E(3),
  p4: T(4, 0), motor4: Tw(4, 'motor'), gearbox: Tw(4, 'gearbox'), turn4: Tw(4, 'turn'), drum4: Tw(4, 'drum'), e4: E(4),
  p5: T(5, 0), winds: Tw(5, 'winds'), lifting: Tw(5, 'lifting'), hook5: Tw(5, 'hook'), e5: E(5),
  p6: T(6, 0), pays: Tw(6, 'pays'), lowering: Tw(6, 'lowering'), e6: E(6),
  p7: T(7, 0), grooves: Tw(7, 'grooves'), guide: Tw(7, 'guide'), neatly: Tw(7, 'neatly'), reduce7: Tw(7, 'reduce'), e7: E(7),
  p8: T(8, 0), turns8: Tw(8, 'turns'), end8: Tw(8, 'end'), never: Tw(8, 'never'), e8: E(8),
  p9: T(9, 0), stops: Tw(9, 'stops'), brake9: Tw(9, 'brake'), holds: Tw(9, 'holds'), drum9: Tw(9, 'drum'), load9: Tw(9, 'load'), e9: E(9),
  p10: T(10, 0), rope10: Tw(10, 'rope'),
  brand: T(11, 0),
};

export const PARTS = [];
export const LISTS = [];
export const CARDS = [
  { id: 'ep', t0: T(1, 0) - .05, t1: E(1) + .3, y: 330, size: 84, track: '3px', title: 'EPISODE 21', sub: "How Does a Crane Rope Drum Work?\nRope Drum Explained", sub_size: 46 },
  { id: 'brand', t0: T(11, 0) - .05, t1: DUR, y: 660, size: 60, track: '3px', title: 'NEWTON CRANE INDUSTRIES', sub: 'Engineering the Movement.', sub_size: 44 },
];
