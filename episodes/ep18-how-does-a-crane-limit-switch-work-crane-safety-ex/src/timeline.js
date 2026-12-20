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
// phrases: 0 hook (what stops the hook?), 1 welcome (title card), 2 meet the limit switch, 3 what it is (detects a predetermined position),
// 4 hoist example (upper limit), 5 travel limit switches (crane / trolley), 6 activated: signal to the control system, 7 small but big role, 8 brand
export const S = {
  a0: T(0, 0), hook: Tw(0, 'hook'), far0: Tw(0, 'far'), hoist0: Tw(0, 'hoist'), e0: E(0),
  welcome: T(1, 0), e1: E(1),
  p2: T(2, 0), e2: E(2),
  p3: T(3, 0), moving: Tw(3, 'moving'), reaches3: Tw(3, 'reaches'), predet: Tw(3, 'predetermined'), position: Tw(3, 'position'), e3: E(3),
  p4: T(4, 0), upper: Tw(4, 'upper'), stop4: Tw(4, 'stop'), maximum: Tw(4, 'maximum'), reaches4: Tw(4, 'reaches'), height: Tw(4, 'height'), e4: E(4),
  p5: T(5, 0), travel: Tw(5, 'travel'), far: Tw(5, 'far'), trolley: Tw(5, 'trolley'), e5: E(5),
  p6: T(6, 0), activated: Tw(6, 'activated'), sends: Tw(6, 'sends'), control: Tw(6, 'control'), system: Tw(6, 'system'), stop6: Tw(6, 'stop'), e6: E(6),
  p7: T(7, 0), small: Tw(7, 'small'), big: Tw(7, 'big'), e7: E(7),
  brand: T(8, 0),
};

export const PARTS = [];
export const LISTS = [
  { head: 'SAFETY CHECK', sub: 'Illustrative', t0: S.small - .1, t1: S.e7 + .5, items: [['Hoist upper limit', S.small], ['Trolley travel limit', S.big - .2]] },
];
export const CARDS = [
  { id: 'ep', t0: T(1, 0) - .05, t1: E(1) + .3, y: 300, size: 84, track: '3px', title: 'EPISODE 17', sub: "How Does a Crane Limit Switch Work?\nCrane Safety Explained", sub_size: 42 },
  { id: 'brand', t0: T(8, 0) - .05, t1: DUR, y: 560, size: 60, track: '3px', title: 'NEWTON CRANE INDUSTRIES', sub: 'Engineering the Movement.', sub_size: 44 },
];
