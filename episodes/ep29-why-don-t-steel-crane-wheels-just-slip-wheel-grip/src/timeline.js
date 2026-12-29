// One timeline, locked to the client's voiceover (audio/voiceover.wav). Text is the client's script.
// Word times: src/words.js. Every scene time is tied to a spoken word, so a re-timed voiceover moves the picture with it.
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
const NOBURN = new Set([12]);   // brand line: drawn by the end card, not burned in as a subtitle
export const GROUPS = raw.map((g, i) => {
  const next = raw[i + 1], nextStart = next ? next.words[0][1] : DUR;
  const t0 = g.words[0][1] - .06, t1 = Math.min(nextStart - .02, g.words[g.words.length - 1][2] + .8);
  return { t0, t1, noburn: NOBURN.has(g.c), words: g.words.map(([w, s, e]) => ({ w, s, e })), text: g.words.map(w => w[0]).join(' ') };
});

export const S = {
  wheels: Tw(0, 'wheels'), rails: Tw(0, 'rails'), why: Tw(0, 'why'),
  welcome: T(1), meet: T(2), drive: Tw(2, 'drive'),
  motor: Tw(3, 'motor'), turns: Tw(3, 'turns'), friction: Tw(3, 'friction'), pushes: Tw(3, 'pushes'), forward: Tw(3, 'forward'),
  p4: T(4), weight: Tw(4, 'weight'), presses: Tw(4, 'presses'),
  p5: T(5), more: Tw(5, 'weight'), grip: Tw(5, 'grip'),
  p6: T(6), small: Tw(6, 'small'),
  p7: T(7), starting: Tw(7, 'starting'), stopping: Tw(7, 'stopping'),
  p8: T(8), speeds: Tw(8, 'speeds'), slows: Tw(8, 'slows'), gradually: Tw(8, 'gradually'),
  p9: T(9), water: Tw(9, 'water'), reduces: Tw(9, 'reduces'), spin: Tw(9, 'spin'), skid: Tw(9, 'skid'),
  p10: T(10), clean: Tw(10, 'clean'),
  p11: T(11), brand: T(12),
};
export const PARTS = [];
export const LISTS = [];
export const CARDS = [{ t0: S.welcome - .2, t1: E(1) + .35, y: 300, size: 84, title: 'EPISODE 26', sub: "Why Don't Steel Crane\nWheels Just Slip?", sub_size: 48, id: 'title', track: '3px' }];
