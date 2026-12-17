"""Newton Reels build: the next queued topic on vishalviswan.pro -> voiceover -> Claude writes the 3D scene
-> 60 fps render -> preview uploaded to the site for approval.

Run once a day by .github/workflows/build.yml. Needs REELS_TOKEN, GEMINI_API_KEY, CLAUDE_CODE_OAUTH_TOKEN,
and Chrome/ffmpeg/node on the machine. Publishing an approved video is a separate step.
"""
import os
import re
import shutil
import subprocess
import sys
import tempfile
from datetime import datetime, timedelta, timezone

import requests

from publisher import ApiError, http, notify

SITE = "https://vishalviswan.pro/newton-reels/api.php"
ROOT = os.path.dirname(os.path.abspath(__file__))
EPS = os.path.join(ROOT, "episodes")
BUSY = ("building", "ready", "approved", "publishing")  # one video in the pipeline at a time
STALE = timedelta(hours=3)                              # a "building" entry older than this was a crashed run
CLAUDE_TOOLS = "Read Write Edit Glob Grep Bash(node tools/render.mjs:*) Bash(ls:*)"


def site(action, method="GET", **kw):
    return http(method, f"{SITE}?a={action}", headers={"X-Reels-Token": os.environ["REELS_TOKEN"]}, **kw)


def set_status(e, status, **extra):
    site("bot_status", "POST", json={"id": e["id"], "status": status, **extra})


def episodes():
    """{number: folder} of the episodes kept in the repo."""
    out = {}
    for d in os.listdir(EPS):
        m = re.match(r"ep(\d+)-", d)
        if m and os.path.isdir(os.path.join(EPS, d)):
            out[int(m.group(1))] = os.path.join(EPS, d)
    return out


def slug(topic):
    return re.sub(r"[^a-z0-9]+", "-", topic.lower()).strip("-")[:50].rstrip("-") or "episode"


def pick(queue, now):
    """The entry to build, or None. Stale 'building' entries are retried; anything else busy waits."""
    for e in queue:
        if e["status"] == "building" and now - datetime.fromisoformat(e["updated"]) > STALE:
            return e
    if any(e["status"] in BUSY for e in queue):
        return None
    return next((e for e in queue if e["status"] == "queued"), None)


def run(cmd, cwd, **kw):
    print("$", " ".join(cmd)[:200], flush=True)
    subprocess.run(cmd, cwd=cwd, check=True, **kw)


def build(e):
    eps = episodes()
    num = int(e.get("episode") or 0) or max(eps) + 1
    base = eps[max(n for n in eps if n != num)]  # the newest other episode is the starting point
    folder = os.path.join(EPS, f"ep{num}-{slug(e['topic'])}")
    shutil.rmtree(folder, ignore_errors=True)    # a rebuild starts clean
    for old in (f for n, f in eps.items() if n == num):
        shutil.rmtree(old, ignore_errors=True)   # same number under an older title
    shutil.copytree(base, folder, ignore=shutil.ignore_patterns("out", "stills", "node_modules", "audio", "events.json"))

    with tempfile.NamedTemporaryFile("w", suffix=".txt", delete=False, encoding="utf-8") as f:
        f.write(e["script"])
    run([sys.executable, os.path.join(ROOT, "voice.py"), f.name, folder], ROOT)
    run(["npm", "ci", "--no-audit", "--no-fund"], os.path.join(folder, "tools"))

    from voice import script_lines
    lines = "\n".join(f"{i}: {' '.join(ws)}" for i, ws in enumerate(script_lines(e["script"])))
    prompt = open(os.path.join(EPS, "PROMPT.md"), encoding="utf-8").read().format(
        episode=num, folder=os.path.basename(folder), base=os.path.basename(base), topic=e["topic"],
        description=e["description"], lines=lines, steps=e.get("steps") or "", note=e.get("note") or "")
    run(["claude", "-p", prompt, "--permission-mode", "acceptEdits", "--allowedTools", CLAUDE_TOOLS,
         "--add-dir", EPS, "--max-turns", "150"], folder, timeout=90 * 60)

    run(["node", "tools/render.mjs", ".", "events"], folder)
    run(["node", "tools/render.mjs", ".", "video", "--fps", "60", "--workers", str(os.cpu_count() or 2),
         "--out", "out/video.mp4"], folder)
    run([sys.executable, "mix.py"], folder)
    final = os.path.join(folder, "out", "final.mp4")
    run(["ffmpeg", "-y", "-loglevel", "error", "-i", "out/video.mp4", "-i", "out/mix.wav", "-af", "loudnorm=I=-14:TP=-1.5",
         "-ar", "48000", "-c:v", "libx264", "-crf", "19", "-preset", "slow", "-c:a", "aac", "-b:a", "256k", "-shortest",
         "-movflags", "+faststart", final], folder)

    with open(final, "rb") as f:
        r = requests.post(f"{SITE}?a=bot_upload&id={e['id']}", data=f, timeout=600,
                          headers={"X-Reels-Token": os.environ["REELS_TOKEN"], "Content-Type": "video/mp4"})
    if not r.ok:
        raise ApiError(f"upload -> {r.status_code}: {r.text[:300]}")
    set_status(e, "ready", episode=num, note="", preview_url=f"api.php?a=video&id={e['id']}")
    notify(f"🎬 Episode {num} is ready for your approval: {e['topic']}\nhttps://vishalviswan.pro/newton-reels/")


def main():
    e = pick(site("bot_list"), datetime.now(timezone.utc))
    if not e:
        print("Nothing to build (queue empty, or a video is waiting for approval or publishing).")
        return
    print("Building:", e["topic"])
    set_status(e, "building")
    try:
        build(e)
    except Exception as ex:
        msg = f"{type(ex).__name__}: {ex}"[:500]
        set_status(e, "failed", note="Build failed: " + msg)
        notify(f"Newton Reels build failed for '{e['topic']}': {msg}", error=True)
        raise


if __name__ == "__main__":
    main()
