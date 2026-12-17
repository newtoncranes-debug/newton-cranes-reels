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
const NOBURN = new Set([9]);                                                // brand line is on the end card
export const GROUPS = raw.map((g, i) => {
  const next = raw[i + 1], nextStart = next ? next.words[0][1] : DUR;
  const t0 = g.words[0][1] - .06, t1 = Math.min(nextStart - .02, g.words[g.words.length - 1][2] + .8);
  return { t0, t1, noburn: NOBURN.has(g.c), words: g.words.map(([w, s, e]) => ({ w, s, e })), text: g.words.map(w => w[0]).join(' ') };
});

// ---- scene times (all from words) ----
// phrases: 0 hook question (motor, drum, wire rope), 1 welcome to Episode 13 (title card), 2 meet the wire rope hoist, 3 motor, 4 gearbox,
// 5 rope drum + wire rope, 6 pulley system + hook block, 7 drum rotates, hook up/down, 8 that's how, 9 brand
export const S = {
  lift: Tw(0, 'lift'), tons: Tw(0, 'tons'), motor0: Tw(0, 'motor'), drum0: Tw(0, 'drum'), wire0: Tw(0, 'wire'), e0: E(0),
  welcome: T(1, 0), e1: E(1),
  meet: T(2, 0), hoist: Tw(2, 'hoist'), e2: E(2),
  first: T(3, 0), motor: Tw(3, 'motor'), rot: Tw(3, 'rotational'), e3: E(3),
  gear: Tw(4, 'gearbox'), reduces: Tw(4, 'reduces'), speed: Tw(4, 'speed'), torque: Tw(4, 'torque'), e4: E(4),
  drives: T(5, 0), drum: Tw(5, 'drum'), winds: Tw(5, 'winds'), unwinds: Tw(5, 'unwinds'), wire: Tw(5, 'wire'), rope: T(5, -1), e5: E(5),
  passes: T(6, 0), pulley: Tw(6, 'pulley'), hookb: Tw(6, 'hook'), block: Tw(6, 'block'), e6: E(6),
  asd: T(7, 0), rotates: Tw(7, 'rotates'), hook: Tw(7, 'hook'), up: Tw(7, 'up'), down: Tw(7, 'down'), lifting: Tw(7, 'lifting'), lowering: Tw(7, 'lowering'), load: Tw(7, 'load'), e7: E(7),
  thats: T(8, 0), heavy: Tw(8, 'heavy'), e8: E(8),
  brand: T(9, 0),
};

export const PARTS = [];
export const LISTS = [];
export const CARDS = [
  { id: 'ep', t0: T(1, 0) - .05, t1: E(1) + .3, y: 300, size: 84, track: '3px', title: 'EPISODE 13', sub: 'How Does a Wire Rope Hoist Work?\nCrane Engineering Explained', sub_size: 42 },
  { id: 'brand', t0: T(9, 0) - .05, t1: DUR, y: 560, size: 60, track: '3px', title: 'NEWTON CRANE INDUSTRIES', sub: 'Engineering the Movement.', sub_size: 44 },
];
