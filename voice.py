"""Newton Reels: script -> voiceover WAV (Gemini TTS) -> word times for the episode page.

    python voice.py <script.txt> <episode_dir>

Writes <episode_dir>/audio/voiceover.wav, tools/words.json and src/words.js (the format src/timeline.js reads:
CH[phrase][word] = [text, start, end]). One script line = one phrase. Needs GEMINI_API_KEY.
"""
import array
import base64
import difflib
import json
import os
import re
import sys
import wave

from publisher import ApiError, http

TTS_MODEL = os.environ.get("TTS_MODEL", "gemini-3.8-flash-tts")
TTS_VOICE = os.environ.get("TTS_VOICE", "Charon")
STYLE = "Say in a friendly, warm and clear voice, like a helpful teacher:"  # Gemini's documented "Say …:" form
TAIL = 1.5          # seconds of picture after the last word (end card)
MIN_MATCH = 0.8     # share of script words the recording must contain, else the voice went off script


def script_lines(text):
    """Non-empty lines, each split into words; lone dashes and bullets are not words."""
    lines = []
    for ln in text.replace("\r\n", "\n").split("\n"):
        ws = [w for w in ln.split() if re.search(r"\w", w)]
        if ws:
            lines.append(ws)
    return lines


def trim(pcm, rate, lead=0.25, tail=0.4, level=650):
    """Cut the silence Gemini sometimes puts before or after the speech (it once left 12 s of it at the start)."""
    a = array.array("h", pcm)
    loud = [i for i in range(0, len(a), rate // 100) if max(map(abs, a[i:i + rate // 100]), default=0) > level]
    if not loud:
        return pcm
    start, end = max(0, loud[0] - int(lead * rate)), min(len(a), loud[-1] + rate // 100 + int(tail * rate))
    return a[start:end].tobytes()


def tts(text, key, path):
    body = {"contents": [{"parts": [{"text": STYLE + "\n\n" + text}]}],
            "generationConfig": {"responseModalities": ["AUDIO"],
                                 "speechConfig": {"voiceConfig": {"prebuiltVoiceConfig": {"voiceName": TTS_VOICE}}}}}
    r = http("POST", f"https://generativelanguage.googleapis.com/v1beta/models/{TTS_MODEL}:generateContent",
             headers={"x-goog-api-key": key}, json=body, timeout=300)
    part = r["candidates"][0]["content"]["parts"][0]["inlineData"]  # 16-bit mono PCM, rate in the mime type
    rate = int(re.search(r"rate=(\d+)", part.get("mimeType", "")).group(1)) if "rate=" in part.get("mimeType", "") else 24000
    pcm = trim(base64.b64decode(part["data"]), rate)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with wave.open(path, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(rate)
        w.writeframes(pcm)
    return len(pcm) / 2 / rate


def transcribe(path):
    """[(word, start, end)] from faster-whisper; imported here so tests don't need it."""
    from faster_whisper import WhisperModel
    import numpy as np
    import soxr
    with wave.open(path, "rb") as w:  # our own 16-bit mono WAV; passing samples skips PyAV, whose API keeps changing
        pcm = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float32) / 32768
        audio = soxr.resample(pcm, w.getframerate(), 16000).astype(np.float32)
    model = WhisperModel("small.en", device="cpu", compute_type="int8")
    segs, _ = model.transcribe(audio, word_timestamps=True, language="en")
    return [(w.word.strip(), w.start, w.end) for s in segs for w in s.words]


def _n(w):
    return re.sub(r"[^a-z0-9]", "", w.lower())


def align(lines, heard):
    """Give every script word a time from the transcript. Words the transcript spelled differently
    (numbers, names) are spread over the gap between their matched neighbours."""
    flat = [w for ln in lines for w in ln]
    sm = difflib.SequenceMatcher(None, [_n(w) for w in flat], [_n(w[0]) for w in heard], autojunk=False)
    t = [None] * len(flat)
    matched = 0
    for a, b, size in sm.get_matching_blocks():
        for k in range(size):
            t[a + k] = (heard[b + k][1], heard[b + k][2])
        matched += size
    if matched < MIN_MATCH * len(flat):
        raise ValueError(f"voiceover matches only {matched}/{len(flat)} script words")
    end = heard[-1][2] if heard else 0.0
    i = 0
    while i < len(flat):
        if t[i] is not None:
            i += 1
            continue
        j = i
        while j < len(flat) and t[j] is None:
            j += 1
        a = t[i - 1][1] if i else (heard[0][1] if heard else 0.0)
        b = t[j][0] if j < len(flat) else end
        step = max(b - a, 0.0) / (j - i)
        for k in range(i, j):
            t[k] = (a + step * (k - i), a + step * (k - i + 1))
        i = j
    out, k = [], 0
    for ln in lines:
        out.append([[w, round(t[k + m][0], 2), round(max(t[k + m][1], t[k + m][0] + 0.05), 2)] for m, w in enumerate(ln)])
        k += len(ln)
    return out


def shift(words, t0):
    return [[[w, round(a - t0, 2), round(b - t0, 2)] for w, a, b in ln] for ln in words]


def noise_burst(a, rate, start):
    """Sample where a burst of noise begins at or after `start`, else None. Gemini sometimes puts one right after the
    last word: it jumps from near silence to about full volume within 10 ms, which the end of a spoken word never does."""
    f, top = rate // 100, 0.4 * max(map(abs, a), default=0)
    for i in range(max(start, 2 * f), len(a) - f, f // 2):
        x = a[i:i + f]
        pk = max(map(abs, x))
        if pk > top and max(map(abs, a[i - f:i])) < pk / 5:  # loud, straight after quiet ...
            y = a[i:i + 2 * f]
            if sum((q - p) ** 2 for p, q in zip(y, y[1:])) > 0.4 * sum(p * p for p in y):  # ... and hiss, not a voice
                return next(k for k in range(i, i + f) if abs(a[k]) > pk / 5)
    return None


def cut_to_script(wav, words, heard, lead=0.3, tail=0.5, level=650):
    """Cuts anything said before the first or after the last script word (Gemini sometimes speaks part of the
    instruction first) and shifts the word times to match. Returns (words, seconds)."""
    first, last = words[0][0][1], words[-1][-1][2]
    with wave.open(wav, "rb") as w:
        rate, params, pcm = w.getframerate(), w.getparams(), w.readframes(w.getnframes())
    t0 = max(0.0, first - lead)
    t1 = min(len(pcm) / 2 / rate, last + tail)
    # Gemini sometimes adds a loud noise burst just after the last word: end at the first silence instead
    a, f = array.array("h", pcm), rate // 50
    for i in range(int(last * rate), int(t1 * rate) - f, f):
        if max(map(abs, a[i:i + f])) <= level:
            t1 = i / rate
            break
    burst = noise_burst(a, rate, int((words[-1][-1][1] + 0.1) * rate))  # the gap before it can be too short for the test above
    if burst and burst / rate < t1:
        print(f"Cut a noise burst after the last word at {burst / rate:.2f}s")
        t1 = burst / rate
    if t0 > 0.5:
        extra = " ".join(h[0] for h in heard if h[2] <= first)
        print(f"Cut {t0:.1f}s before the script" + (f" (heard: {extra[:200]})" if extra else ""))
    else:
        t0 = 0.0
    with wave.open(wav, "wb") as w:
        w.setparams(params)
        out, n = a[int(t0 * rate):int(t1 * rate)], rate // 50
        for k in range(min(n, len(out))):  # 20 ms fade, so the cut itself never clicks
            out[-1 - k] = out[-1 - k] * k // n
        w.writeframes(out.tobytes())
    return shift(words, t0), t1 - t0


def main(script_path, ep):
    text = open(script_path, encoding="utf-8").read()
    lines = script_lines(text)
    wav = os.path.join(ep, "audio", "voiceover.wav")
    key = os.environ.get("GEMINI_API_KEY")
    if not key:
        raise SystemExit("GEMINI_API_KEY is not set")
    secs = tts("\n".join(" ".join(ln) for ln in lines), key, wav)
    print(f"voiceover {secs:.1f}s ({TTS_MODEL}, {TTS_VOICE})")
    heard = transcribe(wav)
    words = align(lines, heard)
    words, secs = cut_to_script(wav, words, heard)
    dur = round(secs + TAIL, 2)
    with open(os.path.join(ep, "tools", "words.json"), "w", encoding="utf-8") as f:
        json.dump(words, f)
    with open(os.path.join(ep, "src", "words.js"), "w", encoding="utf-8") as f:
        f.write("// Word times per spoken phrase. Generated by voice.py (Gemini TTS + faster-whisper).\n"
                f"export const DUR = {dur:.2f};\nexport const CH = {json.dumps(words, ensure_ascii=False)};\n")
    print(f"{len(lines)} phrases, {sum(map(len, lines))} words, DUR {dur}")


if __name__ == "__main__":
    try:
        main(sys.argv[1], sys.argv[2])
    except (ApiError, ValueError) as e:
        raise SystemExit(f"voice.py: {e}")
