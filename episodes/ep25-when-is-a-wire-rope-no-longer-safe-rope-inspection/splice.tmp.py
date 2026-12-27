p = 'src/main.js'
s = open(p).read()
a = s.index('// ================= How do you unload 10 tonnes from a train? =================\n// Illustrative')
b = s.index("/* previous film's jib crane scene, unused")
s = s[:a] + open('src/block.tmp.js').read() + s[b:]
s = s.replace('// How Do You Unload 10 Tonnes From a Train? Vertical 1080x1920.', '// When Is a Wire Rope No Longer Safe? (Episode 24). Vertical 1080x1920.', 1)
s = s.replace('Illustrative model: no dimensions, speeds or test loads are shown.', 'Illustrative model: no dimensions, rope construction or discard limits are shown.', 1)
open(p, 'w').write(s)

p = 'src/timeline.js'
s = open(p).read()
s = s.replace('new Set([14])', 'new Set([12])', 1)
s = s[:s.index('// ---- scene times')]
s += '''// ---- scene times (all from words) ----
// phrases: 0 hook, 1 welcome (title card), 2 meet the inspection, 3 wires and strands, 4 broken wires, 5 wear, 6 rust,
// 7 kink, 8 crushing + birdcage, 9 inspector, 10 out of service, 11 payoff, 12 brand
export const S = {
  holds: Tw(0, 'holds'), isq: Tw(0, 'is'),
  p1: T(1, 0), p2: T(2, 0),
  p3: T(3, 0), wires: Tw(3, 'wires'), twisted: Tw(3, 'twisted'), together: Tw(3, 'together'),
  p4: T(4, 0), broken: Tw(4, 'broken'),
  p5: T(5, 0), wear: Tw(5, 'wear'), thinner: Tw(5, 'thinner'),
  p6: T(6, 0), rust2: Tw(6, 'rust'), even: Tw(6, 'even'), inside: Tw(6, 'inside'),
  p7: T(7, 0), bend: Tw(7, 'bend'), kink: Tw(7, 'kink'), permanent: Tw(7, 'permanent'),
  p8: T(8, 0), crushing: Tw(8, 'crushing'), strands: Tw(8, 'strands'), birdcage: Tw(8, 'birdcage'),
  p9: T(9, 0), checks: Tw(9, 'checks'), replacement: Tw(9, 'replacement'),
  p10: T(10, 0), fails: Tw(10, 'fails'), comes: Tw(10, 'comes'),
  p11: T(11, 0),
  brand: T(12, 0),
};

export const PARTS = [];
export const LISTS = [];
export const CARDS = [
  { id: 'title', t0: T(1, 0) - .05, t1: E(1) + .3, y: 320, size: 84, track: '3px', title: 'EPISODE 24', sub: 'When Is a Wire Rope\\nNo Longer Safe?', sub_size: 58 },
  { id: 'brand', t0: T(12, 0) - .05, t1: DUR, y: 660, size: 60, track: '3px', title: 'NEWTON CRANE INDUSTRIES', sub: 'Engineering the Movement.', sub_size: 44 },
];
'''
open(p, 'w').write(s)
