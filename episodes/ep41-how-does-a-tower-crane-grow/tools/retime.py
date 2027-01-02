"""Adds silence between phrases of audio/recorded.wav where the picture needs time; writes audio/voiceover.wav and src/words.js."""
import json, os, wave
import numpy as np
H = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
GAP = {0: 2.8, 1: .6, 2: 2.5, 3: 2.0, 4: 1.6, 5: 3.0, 6: .5, 7: 2.4, 8: 4.5, 9: 1.0}   # seconds added after phrase i
W = json.load(open(H + '/tools/words_recorded.json')); w = wave.open(H + '/audio/recorded.wav'); r = w.getframerate()
a = np.frombuffer(w.readframes(w.getnframes()), np.int16); out, pos, add, words = [], 0, 0.0, []
for i, p in enumerate(W):
    words.append([[x, round(s + add, 2), round(e + add, 2)] for x, s, e in p])
    if i in GAP:
        lo, hi = int((p[-1][2] - .05) * r), int((W[i + 1][0][1] + .1) * r); n = r // 50
        q = [np.abs(a[k:k + n].astype(int)).max() for k in range(lo, hi - n, n)]; k = lo + n * int(np.argmin(q)) + n // 2   # quietest 20 ms between the phrases
        assert min(q) < 400, (i, min(q)); out += [a[pos:k], np.zeros(int(GAP[i] * r), np.int16)]; pos = k; add += GAP[i]
out.append(a[pos:]); o = np.concatenate(out)
with wave.open(H + '/audio/voiceover.wav', 'wb') as f: f.setnchannels(1); f.setsampwidth(2); f.setframerate(r); f.writeframes(o.tobytes())
assert abs(len(o) / r - len(a) / r - sum(GAP.values())) < .01
open(H + '/src/words.js', 'w', encoding='utf-8').write('export const DUR = 62;\nexport const CH = ' + json.dumps(words, ensure_ascii=False) + ';\n')
for p in words: print(p[0][1], p[-1][2], ' '.join(x[0] for x in p))
