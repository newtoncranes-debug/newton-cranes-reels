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
const NOBURN = new Set([8]);                                                     // brand line is on the end card
export const GROUPS = raw.map((g, i) => {
  const next = raw[i + 1], nextStart = next ? next.words[0][1] : DUR;
  const t0 = g.words[0][1] - .06, t1 = Math.min(nextStart - .02, g.words[g.words.length - 1][2] + .8);
  return { t0, t1, noburn: NOBURN.has(g.c), words: g.words.map(([w, s, e]) => ({ w, s, e })), text: g.words.map(w => w[0]).join(' ') };
});

// ---- scene times (all from words) ----
// phrases: 0 hook (how does it move?), 1 welcome (title card), 2 meet the long-travel mechanism, 3 motor -> gearbox (exploded view),
// 4 gearbox drives the wheels, 5 wheels roll, crane moves forward / backward, 6 multiple driven wheels, 7 payoff, 8 brand
export const S = {
  a0: T(0, 0), weighing: Tw(0, 'weighing'), move0: Tw(0, 'move'), e0: E(0),
  welcome: T(1, 0), e1: E(1),
  p2: T(2, 0), longt: Tw(2, 'long-travel'), e2: E(2),
  p3: T(3, 0), rot: Tw(3, 'rotational'), passes: Tw(3, 'passes'), gearboxes: Tw(3, 'gearboxes'), reduce: Tw(3, 'reduce'), torque: Tw(3, 'torque'), e3: E(3),
  p4: T(4, 0), drives: Tw(4, 'drives'), wheels4: Tw(4, 'wheels'), shaft: Tw(4, 'shaft'), e4: E(4),
  p5: T(5, 0), rails: Tw(5, 'runway'), entire: Tw(5, 'entire'), forward: Tw(5, 'forward'), backward: Tw(5, 'backward'), e5: E(5),
  p6: T(6, 0), multiple: Tw(6, 'multiple'), powered: Tw(6, 'powered'), bridge: Tw(6, 'bridge'), e6: E(6),
  p7: T(7, 0), travels: Tw(7, 'travels'), e7: E(7),
  brand: T(8, 0),
};

export const PARTS = [];
export const LISTS = [
  { head: 'LONG TRAVEL', sub: 'Typical power path', t0: S.p7 - .1, t1: S.brand - .2, items: [['Motor', S.p7], ['Gearbox', S.p7 + .45], ['Shaft / drive', S.p7 + .9], ['Wheels on runway rails', S.travels]] },
];
export const CARDS = [
  { id: 'ep', t0: T(1, 0) - .05, t1: E(1) + .3, y: 330, size: 84, track: '3px', title: 'EPISODE 19', sub: "How Does an EOT Crane Move?\nLong Travel Mechanism Explained", sub_size: 46 },
  { id: 'brand', t0: T(8, 0) - .05, t1: DUR, y: 660, size: 60, track: '3px', title: 'NEWTON CRANE INDUSTRIES', sub: 'Engineering the Movement.', sub_size: 44 },
];
