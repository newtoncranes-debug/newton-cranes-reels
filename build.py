"""Newton Reels build: the next queued topic on vishalviswan.pro -> voiceover -> Claude writes the 3D scene
-> 60 fps render -> preview uploaded to the site for approval.

The office PC does all of it (render_pc.py runs `prepare` here with NEWTON_PC=1). GitHub runs the same steps once a day
only when no finished reel is left (build.yml). Needs REELS_TOKEN, GEMINI_API_KEY, CLAUDE_CODE_OAUTH_TOKEN and
Chrome/ffmpeg/node on the machine. Publishing an approved video is a separate step.
"""
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
from datetime import datetime, timedelta, timezone

import requests

from publisher import SITE, ApiError, notify, site

ROOT = os.path.dirname(os.path.abspath(__file__))
EPS = os.path.join(ROOT, "episodes")
MADE = ("ready", "approved", "publishing")  # finished videos waiting for the client or for their posting slot
AHEAD = 4  # reels in stock, finished or on their way, so the office PC can be off for some days
BACKUP = 1000  # billed minutes of one reel rendered on GitHub's small machines for private repositories (estimate, 3 Jan 2027)
DAILY = 17     # billed minutes of a normal day: the posting and one check
PC = os.environ.get("NEWTON_PC") == "1"
PC_NOTE = "Your PC is making this one."
STYLE = "ep50-what-does-a-crane-sheave-do"  # the look the client approved (2 Jan 2027): every Short starts from this folder
CARD_EP = ("a second two-colour headline 'Episode {}: <topic in 2-4 words>' while the 'Welcome to Episode …' line is spoken, "
           "then it leaves too (as in ../ep26-why-dont-steel-wheels-slip-on-steel-rails)")
CARD_PLAIN = "none: this Short has no episode number, so nothing about episodes appears anywhere"
START_NEW = "Working folder: this folder ({folder}), a copy of {base}, the film whose look the client approved."
START_FIX = ("Working folder: this folder ({folder}). It already holds the finished scene of THIS Short: the client rejected the last video and wants "
             "corrections, not a new film. Keep the animation, cameras, texts and layout exactly as they are; change only what the feedback below asks for, "
             "and whatever the freshly recorded voiceover's new word times break. If the feedback is empty, the corrections are already in the files. "
             "\"What to change\" below is already done. Always add one line to README.md saying what you changed (or that nothing needed changing). "
             "The film whose look the client approved is ../{base}.")
LAYOUT_FIX = ("This folder holds the finished scene of a Short (src/main.js). `node tools/render.mjs . layout` looked at every text of the film and found these "
              "problems, each with its seconds:\n{}\n\nFix them in src/main.js and change nothing else: move the text or its label line to plain sky, ground or a pale wall, "
              "or move the camera or the picture a little. Do not shorten or remove a sum, do not make text smaller than 24 px, and keep the voice, the times, the animation "
              "and the loop (first and last picture equal). Every label line must still point at the part it names: look at a still of each one you moved. "
              "Run the check again until it says 'layout ok'.")
LEFT = "layout.txt"  # in the episode folder: what the layout check still found after the corrections
CLAUDE_TOOLS = "Read Write Edit Glob Grep Bash(node tools/render.mjs:*) Bash(ls:*)"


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


def entry_id(folder):
    """The site entry a folder was built for ('' for hand-made episodes)."""
    try:
        with open(os.path.join(folder, ".entry")) as f:
            return f.read().strip()
    except OSError:
        return ""


def slug(topic):
    return re.sub(r"[^a-z0-9]+", "-", topic.lower()).strip("-")[:50].rstrip("-") or "episode"


def episode_label(e):
    """The number for the title card, read from the title or script ('Episode 24'); 0 when neither has one."""
    m = re.search(r"\bepisode\s+(\d+)", f"{e['topic']}\n{e['script']}", re.I)
    return int(m.group(1)) if m else 0


def pick(queue, now, handed=()):
    """The entry to build, or None: the first queued one in the site's list, which the client can reorder."""
    making = [e for e in queue if e["status"] == "building"]
    if any(e["id"] not in handed for e in making) or len(making) + sum(e["status"] in MADE for e in queue) >= AHEAD:
        return None
    return next((e for e in queue if e["status"] == "queued"), None)


def run(cmd, cwd, **kw):
    print("$", " ".join(cmd)[:200], flush=True)
    r = subprocess.run([shutil.which(cmd[0]) or cmd[0], *cmd[1:]], cwd=cwd, stderr=subprocess.PIPE, encoding="utf-8", errors="replace", **kw)  # which: npm is npm.cmd on Windows
    sys.stderr.write(r.stderr)
    if r.returncode:  # the error text goes into the site note and the run page, not just the log
        raise RuntimeError(f"{os.path.basename(cmd[0])} failed ({r.returncode}): {r.stderr.strip()[-400:]}")


def scene(folder, extra=()):
    """The files Claude writes, to tell whether it changed anything."""
    out = []
    for name in ("src/main.js", "src/timeline.js", *extra):
        with open(os.path.join(folder, name), encoding="utf-8") as f:
            out.append(f.read())
    return out


def last_version(folder, script):
    """{file: text} of this Short's previous scene when a rebuild should keep it: same script, approved look. Else None."""
    from voice import script_lines
    try:
        with open(os.path.join(folder, "tools", "words.json"), encoding="utf-8") as f:
            said = [[w[0] for w in ln] for ln in json.load(f)]
        files = {}
        for name in ("src/main.js", "src/timeline.js", "FACTS.md", "README.md"):
            with open(os.path.join(folder, name), encoding="utf-8") as f:
                files[name] = f.read()
    except FileNotFoundError:
        return None
    return files if said == script_lines(script) and "const CAP = " in files["src/main.js"] else None  # CAP (logo-red subtitles) marks the approved look


def claude(folder, prompt):
    r = subprocess.run(["claude", "-p", "--permission-mode", "acceptEdits", "--allowedTools", CLAUDE_TOOLS,
                        "--add-dir", EPS, "--max-turns", "150"], cwd=folder, timeout=90 * 60, input=prompt,  # stdin: Windows limits a command line to 32,000 characters
                       capture_output=True, encoding="utf-8", errors="replace")
    print(r.stdout, r.stderr, sep="\n", flush=True)
    return r


def layout(folder):
    """Texts that run into each other, stand on the crane or are cut off, one per line; [] when the layout is clean."""
    r = subprocess.run([shutil.which("node") or "node", "tools/render.mjs", ".", "layout"], cwd=folder, capture_output=True,
                       encoding="utf-8", errors="replace", timeout=40 * 60)  # seconds on the PC, many minutes without a graphics card
    found = [ln for ln in r.stdout.splitlines() if re.match(r"[\d.]+-[\d.]+ s: ", ln)]
    print("Layout:", *(found or [r.stdout.strip()[-200:]]), sep="\n  ", flush=True)
    if r.returncode and not found:
        raise RuntimeError(f"the layout check failed: {r.stderr.strip()[-300:]}")
    return found


def build(e, taken=()):
    """Returns (label, folder). label is the episode number shown in the video, or 0 for a Short without one."""
    eps = episodes()  # folder numbers are an internal counter; only the label is shown
    label = episode_label(e)
    mine = [n for n, f in eps.items() if entry_id(f) == e["id"]]
    if not mine:  # folders built before .entry reached the repo: match by title
        mine = [n for n, f in eps.items() if not entry_id(f) and f.endswith("-" + slug(e["topic"]))]
    num = min(mine) if mine else max([*eps, *taken]) + 1
    base = os.path.join(EPS, STYLE)
    last = last_version(eps[max(mine)], e["script"]) if mine else None
    for n in mine:
        shutil.rmtree(eps[n], ignore_errors=True)  # a rebuild starts clean
    folder = os.path.join(EPS, f"ep{num}-{slug(e['topic'])}")
    shutil.copytree(base, folder, ignore=shutil.ignore_patterns("out", "stills", "node_modules", "audio", "events.json", ".entry", "script.txt"))
    for name, text in (last or {}).items():  # rejected but same script: fix that scene, don't draw a new one
        with open(os.path.join(folder, name), "w", encoding="utf-8") as f:
            f.write(text)
    with open(os.path.join(folder, ".entry"), "w") as f:
        f.write(e["id"])

    with tempfile.NamedTemporaryFile("w", suffix=".txt", delete=False, encoding="utf-8") as f:
        f.write(e["script"])
    run([sys.executable, os.path.join(ROOT, "voice.py"), f.name, folder], ROOT)
    run(["npm", "ci", "--no-audit", "--no-fund"], os.path.join(folder, "tools"))

    from voice import script_lines
    lines = "\n".join(f"{i}: {' '.join(ws)}" for i, ws in enumerate(script_lines(e["script"])))
    prompt = open(os.path.join(EPS, "PROMPT.md"), encoding="utf-8").read().format(
        which=f"Episode {label}" if label else "no episode number", card=CARD_EP.format(label) if label else CARD_PLAIN,
        folder=os.path.basename(folder), base=os.path.basename(base), topic=e["topic"],
        description=e["description"], lines=lines, start=(START_FIX if last else START_NEW).format(folder=os.path.basename(folder), base=STYLE), steps=e.get("steps") or "", note=e.get("note") or "")
    extra = ("README.md",) if last else ()  # a fix may need no scene change, but it always gets a README line
    before = scene(folder, extra)
    r = claude(folder, prompt)
    if r.returncode or scene(folder, extra) == before:  # e.g. the Pro plan's usage limit: Claude answers but writes nothing
        said = (r.stdout.strip() or r.stderr.strip())[-400:]
        raise RuntimeError(f"Claude did not write the scene (exit {r.returncode}): {said or 'no output'}")

    left = layout(folder)
    for _ in range(2):
        if not left:
            break
        claude(folder, LAYOUT_FIX.format("\n".join(left)))
        left = layout(folder)
    with open(os.path.join(folder, LEFT), "w", encoding="utf-8") as f:  # finish() shows them to the client
        f.write("\n".join(left))
    run(["node", "tools/render.mjs", ".", "events"], folder)
    return label, folder


def piece(folder, n, i, fps=60):
    """--from/--to seconds for piece i of n, cut on whole frames so the pieces join without gaps."""
    with open(os.path.join(folder, "events.json"), encoding="utf-8") as f:
        frames = round(json.load(f)["dur"] * fps)
    a, b = frames * i // n, frames * (i + 1) // n
    return f"--from {a / fps!r} --to {b / fps!r}"


def assemble(folder, pieces):
    """Joins the rendered pieces, mixes the sound and encodes out/final.mp4."""
    folder = os.path.abspath(folder)  # ffmpeg runs inside folder, so paths handed to it must not be relative
    files = sorted(f for f in os.listdir(pieces) if f.endswith(".mp4"))
    if not files:
        raise RuntimeError(f"no rendered pieces in {pieces}")
    os.makedirs(os.path.join(folder, "out"), exist_ok=True)
    lst = os.path.join(folder, "out", "pieces.txt")
    with open(lst, "w", encoding="utf-8") as f:
        f.write("".join(f"file '{os.path.abspath(os.path.join(pieces, p))}'\n" for p in files))
    run(["ffmpeg", "-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", lst, "-c", "copy", "out/video.mp4"], folder)
    run([sys.executable, "mix.py"], folder)
    final = os.path.join(folder, "out", "final.mp4")
    # the frames are full-range JPEG colours; video players and YouTube/Instagram expect limited-range BT.709
    run(["ffmpeg", "-y", "-loglevel", "error", "-i", "out/video.mp4", "-i", "out/mix.wav", "-af", "loudnorm=I=-14:TP=-1.5",
         "-vf", "scale=in_range=full:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709:flags=accurate_rnd+full_chroma_int,format=yuv420p",
         "-color_range", "tv", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709",
         "-ar", "48000", "-c:v", "libx264", "-crf", "15", "-maxrate", "20M", "-bufsize", "40M", "-preset", "slow",
         "-c:a", "aac", "-b:a", "256k", "-shortest",
         "-movflags", "+faststart", final], folder)
    return final


def entry(id):
    return next(e for e in site("bot_list") if e["id"] == id)


def fail(e, msg):
    msg = msg[:500]
    set_status(e, "failed", note="Build failed: " + msg)
    notify(f"Newton Reels build failed for '{e['topic']}': {msg}", error=True)


def guarded(e, fn, *a):
    try:
        return fn(*a)
    except Exception as ex:
        fail(e, f"{type(ex).__name__}: {ex}")
        raise


def finish(e, final):
    with open(final, "rb") as f:
        r = requests.post(f"{SITE}?a=bot_upload&id={e['id']}", data=f, timeout=600,
                          headers={"X-Reels-Token": os.environ["REELS_TOKEN"].strip(), "Content-Type": "video/mp4"})
    if not r.ok:
        raise ApiError(f"upload -> {r.status_code}: {r.text[:300]}")
    try:
        with open(os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(final))), LEFT), encoding="utf-8") as f:
            left = f.read().strip()
    except OSError:  # a film without the check, such as one uploaded by hand
        left = ""
    note = f"Please look at these moments before you approve, the layout check is not sure about them:\n{left}"[:900] if left else ""
    set_status(e, "ready", note=note, preview_url=f"api.php?a=video&id={e['id']}")
    notify(f"🎬 Ready for your approval: {e['topic']}\nhttps://vishalviswan.pro/newton-reels/")


def handed_over():
    """{entry id: (folder, hours since it was prepared)} of the episodes waiting for the office PC (branch render/<id>) or
    for their upload (done/<id>). The commit subject is the folder name."""
    git = lambda *a: subprocess.run(["git", *a], cwd=ROOT, check=True, capture_output=True, text=True).stdout
    few = () if PC else ("--depth", "1", "--filter=blob:none")  # GitHub starts from an almost empty copy; the PC has a complete one, which this would cut short
    git("fetch", "-q", "--prune", *few, "origin", "+refs/heads/render/*:refs/remotes/origin/render/*", "+refs/heads/done/*:refs/remotes/origin/done/*")
    out, now = {}, datetime.now(timezone.utc).timestamp()
    for ln in git("for-each-ref", "--format=%(refname:lstrip=4) %(committerdate:unix) %(subject)", "refs/remotes/origin/render", "refs/remotes/origin/done").splitlines():
        id, when, folder = ln.split(" ", 2)
        out[id] = (folder, (now - int(when)) / 3600)
    return out


def tidy(queue, handed, now):
    """Entries "building" without a branch belong to a run that died. The PC's own go back in the queue; the others are marked failed."""
    for o in (x for x in queue if x["status"] == "building" and x["id"] not in handed):
        mine, hours = (o.get("note") or "").startswith(PC_NOTE), (now - datetime.fromisoformat(o["updated"])).total_seconds() / 3600
        if mine and (PC or hours >= 4):  # on the PC nothing else makes reels, so its own unfinished one can only be a stopped run
            set_status(o, "queued", note="")
            o["status"] = "queued"
        elif hours >= 4:
            fail(o, "the last build stopped before it could report back. Tap Build again to retry.")
            o["status"] = "failed"


def backup(queue, handed, left, now):
    """What GitHub must do itself: ("take", entry) for one the PC prepared and did not render, ("build", entry or None) for a
    new one, None for nothing. Only when no finished reel is left to post or approve, and the free minutes cover it without
    stopping the posting for the rest of the month. left: free minutes left, None while the repository is public."""
    if any(e["status"] in MADE for e in queue):
        return None
    days = ((now.replace(day=28) + timedelta(days=4)).replace(day=1) - now).days  # until the minutes start again
    if left is not None and left < BACKUP + DAILY * days:
        print(f"::warning::No finished reel left, but {left} free minutes do not cover making one on GitHub. It waits for the office PC.")
        return None
    making = [e for e in queue if e["status"] == "building"]
    old = next((e for e in making if handed.get(e["id"], ("", 0))[1] >= 12), None)
    if old or making:
        return ("take", old) if old else None  # a young one: the PC is at it
    e = next((e for e in queue if e["status"] in ("planned", "queued")), None)
    return ("build", e) if e else None


def github_job():
    """(queue, handed, job) for a run on GitHub."""
    queue, handed, now = site("bot_list"), handed_over(), datetime.now(timezone.utc)
    tidy(queue, handed, now)
    m = site("bot_minutes") or {}
    return queue, handed, backup(queue, handed, m.get("left") if m.get("private") else None, now)


def needed():
    """The daily check: tells build.yml whether the long steps have to run at all."""
    queue, _, job = github_job()
    made = sum(e["status"] in MADE for e in queue)
    print(f"::notice::{made} finished reels in stock. " + ("GitHub makes one itself." if job else "Nothing to do."))
    outputs(need="yes" if job else "no")


def prepare():
    """Step 1: script to scene. Writes id/folder to GITHUB_OUTPUT."""
    if PC:
        queue, handed = site("bot_list"), handed_over()
        tidy(queue, handed, datetime.now(timezone.utc))
        e = pick(queue, None, handed)
    else:
        queue, handed, job = github_job()
        if job and job[0] == "take":
            e = job[1]
            folder = handed[e["id"]][0]
            print("The office PC was off, GitHub renders:", e["topic"])
            set_status(e, "building", note="Your PC was off, so GitHub is rendering this one.")
            subprocess.run(["git", "checkout", "-q", f"origin/render/{e['id']}", "--", f"episodes/{folder}"], cwd=ROOT, check=True)
            subprocess.run(["git", "push", "-q", "origin", "--delete", f"render/{e['id']}"], cwd=ROOT, check=True)  # the PC must not start it too
            return outputs(id=e["id"], folder=folder)
        e = next((x for x in queue if x["status"] == "queued"), None) if job else None
    if not e:
        seen = ", ".join(f"{x['status']}: {x['topic'][:40]}" for x in queue) or "queue empty"
        print(f"::notice::Nothing to build ({seen})")  # shows on the run page
        return
    print("Building:", e["topic"])
    set_status(e, "building", note=PC_NOTE if PC else "GitHub is making this one, because no finished reel was left.")
    taken = [int(re.match(r"ep(\d+)-", f).group(1)) for f, _ in handed.values() if re.match(r"ep\d+-", f)]  # not on main yet
    _, folder = guarded(e, build, e, taken)
    outputs(id=e["id"], folder=os.path.basename(folder))


def outputs(**kv):
    with open(os.environ.get("GITHUB_OUTPUT", os.devnull), "a", encoding="utf-8") as f:
        f.write("".join(f"{k}={v}\n" for k, v in kv.items()))


def prune(folder):
    """Removes older copies of the same Short (same entry, or same title from before .entry existed). The finish
    machine starts from the repo, so the folders prepare replaced must be removed here too."""
    folder, me = os.path.abspath(folder), entry_id(folder)
    tail = re.sub(r"^ep\d+-", "-", os.path.basename(folder))
    for f in episodes().values():
        if os.path.abspath(f) != folder and (entry_id(f) == me or (not entry_id(f) and f.endswith(tail))):
            print("Removing older copy", os.path.basename(f))
            shutil.rmtree(f)


def main(cmd, *a):
    # needed | prepare | piece <folder> <n> <i> | prune <folder> | assemble <folder> <pieces> | finish <id> <final.mp4> | fail <id> <msg>
    if cmd == "prepare":
        prepare()
    elif cmd == "needed":
        needed()
    elif cmd == "piece":
        print(piece(a[0], int(a[1]), int(a[2])))
    elif cmd == "assemble":
        assemble(*a)
    elif cmd == "finish":
        e = entry(a[0])
        guarded(e, finish, e, a[1])
    elif cmd == "prune":
        prune(a[0])
    elif cmd == "fail":
        fail(entry(a[0]), a[1])
    else:
        sys.exit("unknown command " + cmd)


if __name__ == "__main__":
    try:
        main(*sys.argv[1:])
    except Exception as ex:
        if os.environ.get("GITHUB_ACTIONS"):  # annotations are readable on the run page without signing in
            print(f"::error::{type(ex).__name__}: {ex}".replace("\n", "%0A")[:2000], flush=True)
        raise
