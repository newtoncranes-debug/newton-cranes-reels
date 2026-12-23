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
const NOBURN = new Set([9]);                                                    // brand line is on the end card
export const GROUPS = raw.map((g, i) => {
  const next = raw[i + 1], nextStart = next ? next.words[0][1] : DUR;
  const t0 = g.words[0][1] - .06, t1 = Math.min(nextStart - .02, g.words[g.words.length - 1][2] + .8);
  return { t0, t1, noburn: NOBURN.has(g.c), words: g.words.map(([w, s, e]) => ({ w, s, e })), text: g.words.map(w => w[0]).join(' ') };
});

// ---- scene times (all from words) ----
// phrases: 0 hook (sideways?), 1 welcome (title card), 2 meet cross travel, 3 hoist on trolley, 4 motor -> gearbox,
// 5 wheels on rails, 6 hook follows, 7 long + cross travel (top view), 8 payoff, 9 brand
export const S = {
  a0: T(0, 0), sideways: Tw(0, 'sideways'), without: Tw(0, 'without'), e0: E(0),
  welcome: T(1, 0), e1: E(1),
  p2: T(2, 0), longt: Tw(2, 'cross-travel'), e2: E(2),
  p3: T(3, 0), hoist3: Tw(3, 'hoist'), trolley3: Tw(3, 'trolley'), moves3: Tw(3, 'moves'), across: Tw(3, 'across'), bridge3: Tw(3, 'bridge'), e3: E(3),
  p4: T(4, 0), motor4: Tw(4, 'motor'), rot: Tw(4, 'rotational'), gearbox: Tw(4, 'gearbox'), reduces: Tw(4, 'reduces'), torque: Tw(4, 'torque'), e4: E(4),
  p5: T(5, 0), drives: Tw(5, 'drives'), wheels5: Tw(5, 'wheels'), allowing: Tw(5, 'allowing'), travel5: Tw(5, 'travel'), rails: Tw(5, 'rails'), e5: E(5),
  p6: T(6, 0), hook6: Tw(6, 'hook'), sideways6: Tw(6, 'sideways'), e6: E(6),
  p7: T(7, 0), long7: Tw(7, 'long'), thisMv: Tw(7, 'this'), allows: Tw(7, 'allows'), loads: Tw(7, 'loads'), large: Tw(7, 'large'), e7: E(7),
  p8: T(8, 0), cross8: Tw(8, 'cross'),
  brand: T(9, 0),
};

export const PARTS = [];
export const LISTS = [
  { head: 'CROSS TRAVEL', sub: 'Typical power path', t0: S.p8 - .05, t1: S.brand - .15, items: [['Motor', S.p8 + .1], ['Gearbox', S.p8 + .4], ['Trolley wheels', S.cross8], ['Hook moves sideways', S.cross8 + .45]] },
];
export const CARDS = [
  { id: 'ep', t0: T(1, 0) - .05, t1: E(1) + .3, y: 330, size: 84, track: '3px', title: 'EPISODE 20', sub: "How Does a Crane Trolley Move?\nCross Travel Mechanism Explained", sub_size: 46 },
  { id: 'brand', t0: T(9, 0) - .05, t1: DUR, y: 660, size: 60, track: '3px', title: 'NEWTON CRANE INDUSTRIES', sub: 'Engineering the Movement.', sub_size: 44 },
];
