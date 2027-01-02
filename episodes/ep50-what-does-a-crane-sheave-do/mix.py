"""Episode 10 mix: the client's voiceover on top, a quiet synthesized mallet score, procedural foley from window.EV (events.json).
Writes out/mix.wav (48 kHz stereo). Run: python mix.py"""
import json, os, sys
import numpy as np
import soundfile as sf
import soxr
from scipy.ndimage import uniform_filter1d

def box(x, n): return np.maximum(uniform_filter1d(x.astype(np.float64), n, mode='constant'), 0)   # moving average; np.convolve takes minutes on a whole film

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from sfx_local import SR, add, whoosh, thump, click, clack, compress, limit, lp, hp, bp, noise, env_exp, t_, norm  # noqa: E402

ev = json.load(open(os.path.join(HERE, 'events.json'), encoding='utf-8'))
DUR = ev['dur']; EV = ev['ev']
N = int(DUR * SR)
rng = np.random.default_rng(11)

# ---- voice ----
v, vsr = sf.read(os.path.join(HERE, 'audio', 'voiceover.wav'), dtype='float32', always_2d=True)
v = v.mean(axis=1)
if vsr != SR: v = soxr.resample(v, vsr, SR)
v = compress(v / (np.abs(v).max() + 1e-9) * .9, thr=.3, ratio=3)
voice = np.zeros((N, 2), np.float32); add(voice, v, 0.0, 1.0, 0.0)
# voice envelope for ducking (50 ms RMS, smoothed)
win = int(.05 * SR); vr = np.sqrt(box(v ** 2, win))
vr = np.pad(vr, (0, max(0, N - len(vr))))[:N]
speak = np.clip(vr / (vr.max() * .25), 0, 1)
k = int(.25 * SR); speak = box(speak, k)

# ---- score: tuned mallets, round bass, small kick; dry outside, airy while apart ----
def mallet(f, d=1.2, v=1.0, bright=1.0):
    tt = t_(d); x = np.sin(2 * np.pi * f * tt) * np.exp(-tt / (.42 * d))
    x += .35 * bright * np.sin(2 * np.pi * f * 3.98 * tt) * np.exp(-tt / .07)     # marimba-like overtone
    x += .12 * bright * np.sin(2 * np.pi * f * 9.2 * tt) * np.exp(-tt / .02)
    a = np.minimum(1, tt / .002); return (x * a * v).astype(np.float32)
def glass(f, d=3.0, v=1.0):
    tt = t_(d); x = sum(np.sin(2 * np.pi * f * m * tt + m) * np.exp(-tt / (d * .5 / m)) / m for m in (1, 2.76, 5.4))
    return (x * np.minimum(1, tt / .03) * v).astype(np.float32)
def bass(f, d=.5, v=1.0):
    tt = t_(d); x = np.sin(2 * np.pi * f * tt) + .3 * np.sin(4 * np.pi * f * tt) + .12 * np.sin(6 * np.pi * f * tt)
    return (x * np.exp(-tt / (d * .5)) * np.minimum(1, tt / .005) * v).astype(np.float32)
def kick(v=1.0):
    tt = t_(.25); f = 48 + 90 * np.exp(-tt / .03); x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-tt / .09)
    return (x * v).astype(np.float32)
def hz(m): return 440 * 2 ** ((m - 69) / 12)

mus = np.zeros((N, 2), np.float32)
BPM = 120; B = 60 / BPM
CH = [[62, 65, 69, 72, 76], [58, 62, 65, 69, 74], [55, 58, 62, 65, 69], [57, 62, 64, 67, 71]]
BS = [38, 34, 31, 33]
def bar_at(t): return int(t / (4 * B))
MU = next(e for e in EV if e['type'] == 'music')
def section(t):
    if t < MU['a']: return 'A'        # 5 TON crane, welcome, rated capacity: dry pulse
    if t < MU['b']: return 'IN'       # overload section: sustained, airy
    if t < MU['end']: return 'B'      # how it works, crane holds the load: full pulse
    return 'END'
t = 0.0; step = B / 2; i = 0
while t < DUR:
    s = section(t); ch = CH[bar_at(t) % 4]; pan = [-.4, .3, -.2, .4][i % 4]
    if s == 'A':
        if i % 2 == 0: add(mus, mallet(hz(ch[(i // 2) % 5]), 1.0, .32), t, 1, pan)
        if i % 8 == 0: add(mus, bass(hz(BS[bar_at(t) % 4]), 1.1, .45), t, 1, 0)
    elif s == 'IN':
        if i % 8 == 0: [add(mus, glass(hz(n + 12), 4.0, .11), t + j * .06, 1, (j - 2) * .3) for j, n in enumerate(ch[1:4])]
        if i % 4 == 2: add(mus, mallet(hz(ch[(i // 4) % 5] + 12), 1.6, .12, .5), t, 1, -pan)
        if i % 8 == 0: add(mus, bass(hz(BS[bar_at(t) % 4]), 1.6, .25), t, 1, 0)
    elif s == 'B':
        add(mus, mallet(hz(ch[i % 5] + (12 if i % 4 == 3 else 0)), .9, .28 if i % 2 == 0 else .18), t, 1, pan)
        if i % 4 == 0: add(mus, bass(hz(BS[bar_at(t) % 4]), .9, .5), t, 1, 0)
        if i % 4 == 0: add(mus, kick(.45), t, 1, 0)
        if i % 4 == 2: add(mus, (hp(noise(.05), 6000) * env_exp(.05, .012) * .08).astype(np.float32), t, 1, .3)
    t += step; i += 1
for j, n in enumerate([50, 57, 62, 65, 69, 74]): add(mus, glass(hz(n + 12 if n < 60 else n), 5.0, .14), MU['end'] + j * .05, 1, (j - 2.5) * .25)
add(mus, bass(hz(38), 3.5, .5), MU['end'], 1, 0)
add(mus, kick(.5), MU['end'], 1, 0)
# music ducked deeper while the voice speaks (about 15 dB)
duck = (1 - .82 * speak)[:, None]
mus *= duck

# ---- foley from the page's events ----
fx = np.zeros((N, 2), np.float32)
def hum(d, f, v):
    tt = t_(d); x = (np.sin(2 * np.pi * f * tt) + .5 * np.sin(4 * np.pi * f * tt) + .25 * np.sin(6 * np.pi * f * tt)) * .5
    x += bp(noise(d), f * 6, f * 14) * .25
    a = np.minimum(1, np.minimum(tt / .25, (d - tt) / .35)); return (x * a * v).astype(np.float32)
def metal_clank(v=1.0, f=420):
    tt = t_(.9); x = sum(np.sin(2 * np.pi * f * m * tt) * np.exp(-tt / (.25 / m ** .5)) for m in (1, 1.58, 2.31, 3.7))
    return ((x * .3 + bp(noise(.9), 1500, 6000) * np.exp(-tt / .015) * .8) * v).astype(np.float32)
for e in EV:
    ty, t0 = e['type'], e['t']
    if ty == 'explode':
        for d, p in ((0, .3), (.1, .1), (.2, -.1), (.3, -.3), (.4, 0)): add(fx, whoosh(.8, .5), t0 + d - .1, .6, p)
    elif ty == 'close': add(fx, whoosh(.9, .45), t0, .8, 0)
    elif ty == 'land':
        add(fx, thump(.8, 60), t0, .9, 0); add(fx, metal_clank(.5, 380), t0, .7, 0)
    elif ty == 'tick': add(fx, click(1.8, .35), t0, .5, 0)
    elif ty == 'card': add(fx, whoosh(.6, .3), t0 - .2, .5, 0)
    elif ty == 'clank': add(fx, metal_clank(.6, 520), t0, .6, 0); add(fx, thump(.6, 70), t0, .6, 0)
    elif ty == 'button': add(fx, click(2.2, .6), t0, .8, .2); add(fx, clack(.5, .3), t0 + .01, .5, .2)
    elif ty == 'motor':
        d = e['t1'] - t0 + .4; f = {'ct': 62, 'hoist': 55, 'motor': 58, 'gear': 52, 'field': 50}[e['kind']]
        add(fx, hum(d, f, .18 if e['kind'] != 'field' else .12), t0 - .2, 1, 0)
    elif ty == 'jolt':   # trolley stopped suddenly: soft thump and a short wire-rope creak
        add(fx, thump(.7, 65), t0, .8, 0); add(fx, metal_clank(.25, 300), t0, .5, 0)
        tt = t_(.6); add(fx, (bp(noise(.6), 700, 2200) * np.exp(-tt / .18) * .12).astype(np.float32), t0 + .05, 1, .2)
    elif ty == 'alarm':  # overload warning: soft two-tone beeps, kept well under the voice
        d = e['t1'] - t0; k = 0
        while k * .5 < d - .2:
            f = 880 if k % 2 == 0 else 660; tt = t_(.22)
            x = (np.sin(2 * np.pi * f * tt) + .25 * np.sin(4 * np.pi * f * tt)) * np.minimum(1, np.minimum(tt / .01, (.22 - tt) / .04))
            add(fx, (x * .06).astype(np.float32), t0 + k * .5, 1, 0); k += 1
    elif ty == 'roll':   # bridge travelling: low wheel rumble on the rail plus soft rail-joint knocks
        d = e['t1'] - t0; tt = t_(d)
        x = bp(noise(d), 45, 220) * (.7 + .3 * np.sin(2 * np.pi * 2.1 * tt)) + .25 * np.sin(2 * np.pi * 62 * tt)
        a = np.minimum(1, np.minimum(tt / .6, (d - tt) / .7)); add(fx, (x * a * .09).astype(np.float32), t0, 1, 0)
        for k in range(1, int(d / .9)): add(fx, thump(.25, 80), t0 + k * .9, .35, .2)
    elif ty == 'firework':   # far burst: soft low boom, then crackle falling away
        add(fx, thump(1.1, 48), t0, e.get('v', 1) * .8, e.get('p', 0)); tt = t_(1.5)
        cr = noise(1.5) * (rng.random(len(tt)) > .9985); cr = np.convolve(cr, np.exp(-np.arange(160) / 22), 'same')[:len(tt)]
        add(fx, (hp(cr, 1800) * np.exp(-tt / .5) * .7 + bp(noise(1.5), 300, 2400) * np.exp(-tt / .22) * .12).astype(np.float32), t0 + .06, e.get('v', 1) * .7, e.get('p', 0))
    elif ty == 'whoosh': add(fx, whoosh(.7, .5), t0 - .1, .7, .2)
    elif ty == 'buzz':   # energised coil: faint 100 Hz hum
        d = e['t1'] - t0; tt = t_(d); x = np.sin(2 * np.pi * 100 * tt) + .3 * np.sin(2 * np.pi * 200 * tt)
        a = np.minimum(1, np.minimum(tt / .3, (d - tt) / 1.5)); add(fx, (x * a * .035).astype(np.float32), t0, 1, 0)
    elif ty == 'clack':  # armature plate pulled against the magnet body
        add(fx, clack(.8, .7), t0, .8, 0); add(fx, metal_clank(.25, 900), t0, .5, 0)
    elif ty == 'spindown':   # shaft braked to rest: hum pitch falls away
        d = e['t1'] - t0; tt = t_(d); f = 100 - 75 * np.clip(tt / d, 0, 1) ** .6
        ph = 2 * np.pi * np.cumsum(f) / SR
        x = (np.sin(ph) + .45 * np.sin(2 * ph) + .2 * np.sin(3 * ph)) * .5 + bp(noise(d), 400, 1800) * .12
        a = (1 - np.clip(tt / d, 0, 1)) ** 1.5; add(fx, (x * a * .08).astype(np.float32), t0, 1, 0)
    elif ty == 'zip':    # rope running over the sheaves as it is threaded: short bright whoosh
        add(fx, hp(whoosh(.55, .5), 900).astype(np.float32), t0, .55, .3)
    elif ty == 'strain': # straining at a load that will not move: low creak and wire tension hum
        d = e['t1'] - t0; tt = t_(d)
        x = bp(noise(d), 90, 260) * (.6 + .4 * np.sin(2 * np.pi * 1.3 * tt)) + .3 * np.sin(2 * np.pi * 73 * tt)
        a = np.minimum(1, np.minimum(tt / .4, (d - tt) / .5)); add(fx, (x * a * .05).astype(np.float32), t0, 1, 0)
    elif ty == 'pulley': # sheaves turning: soft regular bearing ticks plus a faint rope hiss
        d = e['t1'] - t0
        for k in range(int(d / .11)): add(fx, click(.7, .14), t0 + k * .11, .4, (-.3 if k % 2 else .3))
        tt = t_(d); add(fx, (bp(noise(d), 1500, 5000) * np.sin(np.pi * tt / d) * .03).astype(np.float32), t0, 1, 0)
    elif ty == 'gear':   # gear train running: low hum plus a faint tooth-mesh whine
        d = e['t1'] - t0; tt = t_(d)
        x = .6 * np.sin(2 * np.pi * 50 * tt) + .25 * np.sin(2 * np.pi * 100 * tt) + .12 * np.sin(2 * np.pi * 21 * 14 * tt) + bp(noise(d), 300, 1200) * .1
        a = np.minimum(1, np.minimum(tt / .5, (d - tt) / .25))
        add(fx, (x * a * .07).astype(np.float32), t0, 1, 0)
    elif ty == 'spin' and 'f0' in e:   # motor already running fast: steady hum
        d = e['t1'] - t0; tt = t_(d); f = e['f0']
        x = (np.sin(2 * np.pi * f * tt) + .45 * np.sin(4 * np.pi * f * tt) + .2 * np.sin(6 * np.pi * f * tt)) * .5 + bp(noise(d), 400, 1800) * .12
        a = np.minimum(1, np.minimum(tt / .15, (d - tt) / .4))
        add(fx, (x * a * .08).astype(np.float32), t0, 1, 0)
    elif ty == 'spin':   # motor spinning up: 50 Hz-family hum whose pitch rises with the rotor, then steady
        d = e['t1'] - t0; tt = t_(d); f = 40 + 60 * np.clip(tt / 1.8, 0, 1) ** .7
        ph = 2 * np.pi * np.cumsum(f) / SR
        x = (np.sin(ph) + .45 * np.sin(2 * ph) + .2 * np.sin(3 * ph)) * .5 + bp(noise(d), 400, 1800) * .12
        a = np.minimum(1, np.minimum(tt / .4, (d - tt) / .3))
        add(fx, (x * a * .08).astype(np.float32), t0, 1, 0)
fx *= (1 - .45 * speak)[:, None]

mix = voice * 1.0 + mus * .09 + fx * .42   # effects raised after the film (.32) was approved: the client wants them a little louder, the chime low
mix[:, 0] = limit(mix[:, 0], .95); mix[:, 1] = limit(mix[:, 1], .95)
os.makedirs(os.path.join(HERE, 'out'), exist_ok=True)
sf.write(os.path.join(HERE, 'out', 'mix.wav'), mix, SR, subtype='PCM_24')
for name, b in (('voice', voice), ('music', mus * .09), ('fx', fx * .42)):
    r = np.sqrt(np.mean(b ** 2) + 1e-12); print(f'{name:6s} rms {20 * np.log10(r):6.1f} dBFS')
print('out/mix.wav', round(DUR, 2), 's')
