"""Moves parts of audio/recorded.wav to the times the picture needs (silence is added, nothing is cut); writes audio/voiceover.wav and src/words.js."""
import json, os, wave
import numpy as np
H = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
DUR = 56
START = {(3, 0): 12.9, (4, 0): 18.6, (5, 0): 23.0, (5, 7): 29.2, (6, 0): 31.9, (7, 0): 35.2, (8, 0): 38.2, (9, 0): 44.6, (10, 0): 50.3}   # (phrase, word): second it starts
W = json.load(open(H + '/tools/words_recorded.json')); w = wave.open(H + '/audio/recorded.wav'); r = w.getframerate()
a = np.frombuffer(w.readframes(w.getnframes()), np.int16); out, pos, add, words, last = [], 0, 0.0, [], None
for i, p in enumerate(W):
    words.append([])
    for j, (x, s, e) in enumerate(p):
        if (i, j) in START:
            gap = START[i, j] - s - add; assert gap >= 0, (i, j, gap)
            lo, hi = int((last - .05) * r), int((s + .1) * r); n = r // 50
            q = [np.abs(a[k:k + n].astype(int)).max() for k in range(lo, hi - n, n)]; k = lo + n * int(np.argmin(q)) + n // 2   # quietest 20 ms before the word
            assert min(q) < 400, (i, j, min(q)); out += [a[pos:k], np.zeros(int(gap * r), np.int16)]; pos = k; add += gap
        words[-1].append([x, round(s + add, 2), round(e + add, 2)]); last = e
out.append(a[pos:]); o = np.concatenate(out)
with wave.open(H + '/audio/voiceover.wav', 'wb') as f: f.setnchannels(1); f.setsampwidth(2); f.setframerate(r); f.writeframes(o.tobytes())
open(H + '/src/words.js', 'w', encoding='utf-8').write(f'export const DUR = {DUR};\nexport const CH = ' + json.dumps(words, ensure_ascii=False) + ';\n')
for p in words: print(p[0][1], p[-1][2], ' '.join(x[0] for x in p))
