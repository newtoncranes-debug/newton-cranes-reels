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
// phrases: 0 hook (motor, gearbox, rotating shaft), 1 welcome (title card), 2 meet the gear coupling (zoom in), 3 connects two shafts, transmits torque,
// 4 gear teeth: exploded hubs + sleeve, teeth engage, 5 "something interesting", 6 misalignment while transmitting torque,
// 7 hoisting and travelling systems, 8 payoff, 9 brand
export const S = {
  a0: T(0, 0), crane0: Tw(0, 'crane'), transfers: Tw(0, 'transfers'), power0: Tw(0, 'power'), gearbox: Tw(0, 'gearbox'), shaft0: Tw(0, 'rotating'), e0: E(0),
  welcome: T(1, 0), e1: E(1),
  p2: T(2, 0), gearw: Tw(2, 'gear'), coupw: Tw(2, 'coupling'), e2: E(2),
  p3: T(3, 0), shafts: Tw(3, 'shafts'), transmit: Tw(3, 'transmit'), torque: Tw(3, 'torque'), e3: E(3),
  p4: T(4, 0), uses: Tw(4, 'uses'), specially: Tw(4, 'specially'), gear4: Tw(4, 'gear'), teeth: Tw(4, 'teeth'), transfer: Tw(4, 'transfer'), power4: Tw(4, 'power'), e4: E(4),
  p5: T(5, 0), e5: E(5),
  p6: T(6, 0), accom: Tw(6, 'accommodate'), small: Tw(6, 'small'), mis: Tw(6, 'misalignment'), whilew: Tw(6, 'while'), transmitting: Tw(6, 'transmitting'), e6: E(6),
  p7: T(7, 0), crane7: Tw(7, 'crane'), hoisting: Tw(7, 'hoisting'), travelling: Tw(7, 'travelling'), e7: E(7),
  p8: T(8, 0), power8: Tw(8, 'power'), transmission: Tw(8, 'transmission'), movements: Tw(8, 'movements'), e8: E(8),
  brand: T(9, 0),
};

export const PARTS = [];
export const LISTS = [];
export const CARDS = [
  { id: 'ep', t0: T(1, 0) - .05, t1: E(1) + .3, y: 300, size: 84, track: '3px', title: 'EPISODE 16', sub: 'What Is a Gear Coupling?\nHow Crane Power Is Transmitted', sub_size: 42 },
  { id: 'brand', t0: T(9, 0) - .05, t1: DUR, y: 560, size: 60, track: '3px', title: 'NEWTON CRANE INDUSTRIES', sub: 'Engineering the Movement.', sub_size: 44 },
];
