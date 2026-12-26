# Heuristic word timing: speech chunks from pauses, words spread by syllable weight, boundaries snapped to energy dips.
import sys, json, re, numpy as np, soundfile as sf
x, sr = sf.read(sys.argv[1], dtype='float32'); x = x if x.ndim == 1 else x.mean(1)
hop = int(sr * .01); fr = np.array([np.sqrt(np.mean(x[i:i+hop*2]**2)+1e-12) for i in range(0, len(x)-hop*2, hop)])
db = 20*np.log10(fr); db = np.convolve(db, np.ones(3)/3, 'same')
CH = json.load(open(sys.argv[2]))
thr = db.max() - 38
sp = db > thr
# chunk boundaries: runs of speech separated by >=0.18s silence
runs = []; i = 0; n = len(sp)
while i < n:
    if sp[i]:
        j = i
        while j < n and (sp[j] or (j+18 < n and sp[j:j+18].any())): j += 1
        runs.append([i*.01, j*.01]); i = j
    else: i += 1
runs = [r for r in runs if r[1]-r[0] > .15]
m = [runs[0]]
for r in runs[1:]:
    if r[0] - m[-1][1] < .205: m[-1][1] = r[1]
    else: m.append(r)
runs = m
print('chunks', len(runs), 'expected', len(CH), file=sys.stderr)
for r in runs: print(' %.2f-%.2f' % tuple(r), file=sys.stderr)
if len(sys.argv) > 4:   # explicit grouping of pause-runs into phrases, e.g. 0|1-2|3-4
    G = [[int(v) for v in g.split('-')] for g in sys.argv[4].split('|')]
    runs = [[runs[g[0]][0], runs[g[-1]][1]] for g in G]
assert len(runs) == len(CH)
def syl(w):
    if w == '8': return 1
    if w == 'trade-off:': return 2
    w = re.sub(r'[^a-z0-9]', '', w.lower())
    if w.isdigit(): return 2
    s = len(re.findall(r'[aeiouy]+', w)); s -= w.endswith('e') and s > 1 and not w.endswith('le')
    return max(1, s)
out = []
for (a, b), words in zip(runs, CH):
    wts = np.array([syl(w) + .35 for w in words]); cum = np.concatenate([[0], np.cumsum(wts)]) / wts.sum()
    bnd = a + cum * (b - a)
    for k in range(1, len(words)):   # snap inner boundaries to local energy minimum within ±0.1s
        lo, hi = int((bnd[k]-.07)/.01), int((bnd[k]+.07)/.01)
        lo = max(lo, int((bnd[k-1]+.1)/.01)); hi = min(hi, int((bnd[k+1]-.1)/.01))
        if hi > lo: bnd[k] = (lo + int(np.argmin(db[lo:hi]))) * .01
    out.append([[w, round(float(bnd[k]), 2), round(float(bnd[k+1]), 2)] for k, w in enumerate(words)])
json.dump(out, open(sys.argv[3], 'w'))
for g in out: print(' '.join(f'{w}@{s}' for w, s, e in g))
