"""Small synthesized sound helpers for this film (numpy/scipy only)."""
import numpy as np
from scipy.signal import butter, sosfilt, lfilter
from scipy.ndimage import maximum_filter1d, uniform_filter1d
SR = 48000
_rng = np.random.default_rng(5)
def t_(d): return np.arange(int(round(d * SR))) / SR
def env_exp(d, tau): return np.exp(-t_(d) / tau)
def bp(x, lo, hi, o=2): return sosfilt(butter(o, [lo, hi], 'band', fs=SR, output='sos'), x)
def lp(x, f, o=2): return sosfilt(butter(o, f, 'low', fs=SR, output='sos'), x)
def hp(x, f, o=2): return sosfilt(butter(o, f, 'high', fs=SR, output='sos'), x)
def noise(d): return _rng.standard_normal(int(round(d * SR)))
def norm(x, p=1.0): m = np.abs(x).max(); return x * (p / m) if m > 0 else x
def click(pitch=1.0, v=1.0):
    d = .05; tt = t_(d)
    x = hp(noise(d), 2500) * env_exp(d, .0015) + .5 * np.sin(2 * np.pi * 3200 * pitch * tt) * env_exp(d, .008)
    return (norm(x) * v).astype(np.float32)
def clack(pitch=1.0, v=1.0):
    d = .08; tt = t_(d)
    x = hp(noise(d), 1200) * env_exp(d, .004) + .6 * np.sin(2 * np.pi * 900 * pitch * tt) * env_exp(d, .015)
    return (norm(x) * v).astype(np.float32)
def whoosh(d=.35, v=1.0):
    n = noise(d); out = np.zeros_like(n); B = 480
    for i in range(0, len(n), B):
        u = i / len(n); f = 300 + 2600 * np.sin(np.pi * u) ** 2
        seg = n[max(0, i - 2048):i + B]; y = bp(seg, f * .6, min(f * 1.6, SR / 2 - 100))
        out[i:i + B] = y[-len(n[i:i + B]):]
    a = np.sin(np.pi * np.linspace(0, 1, len(n))) ** 1.5
    return (norm(out * a) * v).astype(np.float32)
def thump(v=1.0, f=70):
    d = .35; tt = t_(d)
    return (norm(np.sin(2 * np.pi * f * tt * (1 - .3 * tt)) * env_exp(d, .07) + lp(noise(d), 300) * env_exp(d, .02) * .5) * v).astype(np.float32)
def compress(x, thr=.25, ratio=3.5, win=.01):
    e = np.sqrt(uniform_filter1d(x.astype(np.float64) ** 2, int(win * SR)) + 1e-12)
    g = np.where(e > thr, (thr + (e - thr) / ratio) / e, 1.0)
    g = uniform_filter1d(g, int(.02 * SR))
    return (x * g).astype(np.float32)
def limit(x, ceil=.9, look=.005):
    n = int(look * SR); pk = maximum_filter1d(np.abs(x), 2 * n + 1)
    g = np.minimum(1, ceil / np.maximum(pk, 1e-9)); g = uniform_filter1d(g, n)
    return (x * np.minimum(g, ceil / np.maximum(np.abs(x), 1e-9))).astype(np.float32)
def add(buf, x, at, gain=1.0, pan=0.0):
    s = int(at * SR)
    if s >= len(buf) or s + len(x) <= 0: return
    if s < 0: x = x[-s:]; s = 0
    x = x[:len(buf) - s]
    buf[s:s + len(x), 0] += x * gain * np.sqrt((1 - pan) / 2) * 1.414
    buf[s:s + len(x), 1] += x * gain * np.sqrt((1 + pan) / 2) * 1.414
