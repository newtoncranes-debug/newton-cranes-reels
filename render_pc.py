"""Makes the daily reels on the office PC: script, voice, 3D scene, video, sound, preview on the Newton Reels page.

Runs from its own copy of the repository until the stock is full (AHEAD in build.py). Two ways to start it:
- "Build reels" on the desktop (--now): at once. The first time it asks for the three keys (keys_pc.py).
- Windows Task Scheduler, every 10 minutes: it ends at once while somebody uses the PC.
A reel whose scene is written is pushed as branch render/<entry id>, so nothing is lost when the PC is switched off, and it
can be rendered without internet. The finished film waits as local branch out/<entry id> until it can be uploaded.
Without the keys it only renders what GitHub prepared, and hands the film back as branch done/<entry id> (done.yml uploads it).
Log: render_pc.log next to this file.
"""
import ctypes
import json
import os
import shutil
import socket
import subprocess
import sys
import tempfile
import time
import urllib.request

import keys_pc

os.environ["PYTHONUTF8"] = "1"  # for build.py and its helpers: titles and messages contain emoji, which Windows' own encoding cannot write

ROOT = os.path.dirname(os.path.abspath(__file__))
CHROMES = (r"C:\Program Files\Google\Chrome\Application\chrome.exe", r"C:\Program Files (x86)\Google\Chrome\Application\chrome.exe")
PAGE = "https://vishalviswan.pro/newton-reels/api.php?a=pc&doing="
IDLE = 10 * 60  # seconds without mouse or keyboard before a render may start by itself; a started one is finished
STOCK_UP = 3 * 3600  # seconds between downloads of prepared reels while the PC is in use, so that there is work when it is offline
PAUSE = 6 * 3600  # seconds without a new try by itself after a failure, or a used-up Claude limit would fail one topic after the other
LIMIT = 95 * 2 ** 20  # GitHub refuses files over 100 MB
BOT = ("-c", "user.name=reels-bot", "-c", "user.email=41898282+github-actions[bot]@users.noreply.github.com")
keys = {}
window = None  # the desktop window (--now); everything else goes to the log


def say(text):
    print(time.strftime("%F %T"), text, flush=True)
    if window is not None:
        os.write(window, (text + "\r\n").encode("utf-8", "replace"))


def git(*a):
    return subprocess.run(["git", *a], cwd=ROOT, check=True, capture_output=True, text=True, errors="replace").stdout.strip()


def refs(where):
    """{entry id: commit} of the branches under refs/<where>/, oldest first."""
    return dict(ln.split()[::-1] for ln in git("for-each-ref", "--sort=committerdate", "--format=%(objectname) %(refname:lstrip=-1)", f"refs/{where}").splitlines())


def page(doing="waiting"):
    """Tells the page what this PC does, for the line "Your PC is ..."."""
    try:
        urllib.request.urlopen(PAGE + doing, timeout=10).close()
    except OSError:
        pass


def fetch():
    """Downloads the prepared reels; False without a connection."""
    try:
        git("fetch", "-q", "--prune", "origin", "+refs/heads/main:refs/remotes/origin/main", "+refs/heads/render/*:refs/remotes/origin/render/*")
    except subprocess.CalledProcessError as e:
        print(time.strftime("%F %T"), "no connection to GitHub:", (e.stderr or "").strip()[-200:], flush=True)
        return False
    open(os.path.join(ROOT, ".fetched"), "w").close()
    return True


def fresh(name, seconds):
    """True when the marker file was written less than `seconds` ago."""
    try:
        return time.time() - os.path.getmtime(os.path.join(ROOT, name)) < seconds
    except OSError:
        return False


def made():
    """Films finished here for a reel that still waits; forgets those that were delivered, taken over or prepared anew."""
    asked, out = refs("remotes/origin/render"), {}
    for id in refs("heads/out"):
        if asked.get(id) == git("rev-parse", f"out/{id}^"):
            out[id] = id in refs("remotes/origin/done")  # True: already sent, GitHub is uploading it
        else:
            git("branch", "-q", "-D", f"out/{id}")
            git("update-ref", "-d", f"refs/remotes/origin/done/{id}")
    return out


def build(*a, **env):
    """Runs build.py with the keys. True when it worked."""
    return subprocess.run([sys.executable, "build.py", *a], cwd=ROOT, env={**os.environ, **keys, **env}).returncode == 0


def send():
    """Delivers finished films. Call after fetch()."""
    for id in [id for id, sent in made().items() if not sent]:
        if keys:
            deliver(id)
        else:
            git("push", "-q", "-f", "origin", f"out/{id}:refs/heads/done/{id}")
            git("update-ref", f"refs/remotes/origin/done/{id}", f"out/{id}")
            say("Sent. It appears on the Newton Reels page in a few minutes.")


def deliver(id):
    """Uploads the film itself, keeps the episode source on main and removes the branches."""
    git("checkout", "-q", "-f", "--detach", f"out/{id}")
    name = git("log", "-1", "--format=%s")
    folder, error = os.path.join("episodes", name), os.path.join(ROOT, "RENDER_ERROR.txt")
    if os.path.exists(error):
        with open(error, encoding="utf-8") as f:
            ok = build("fail", id, f.read())
    else:
        say("  uploading")
        ok = build("finish", id, os.path.join(folder, "out", "final.mp4"))
        if ok:
            with tempfile.TemporaryDirectory() as tmp:
                keep = shutil.copytree(os.path.join(ROOT, folder), os.path.join(tmp, name), ignore=shutil.ignore_patterns("out", "audio", "node_modules", "stills"))
                home()
                shutil.rmtree(os.path.join(ROOT, folder), ignore_errors=True)
                shutil.copytree(keep, os.path.join(ROOT, folder))
            build("prune", folder)
            git("add", "-A", "episodes")
            if git("status", "--porcelain", "episodes"):
                git(*BOT, "commit", "-q", "-m", f"episode: {time.strftime('%F')}")
                for left in (1, 0):  # the posting job may have saved its state in between
                    try:
                        git("push", "-q", "origin", "HEAD:main")
                        break
                    except subprocess.CalledProcessError:
                        if not left:
                            raise
                        fetch()
                        git(*BOT, "rebase", "-q", "origin/main")
            say("It is on the Newton Reels page, ready for your approval.")
    if ok:
        git("push", "-q", "origin", "--delete", f"render/{id}")
        fetch()
        made()  # forgets the local copy
    else:
        say("The upload did not work. It is tried again later.")


def home():
    """Back to GitHub's newest version, which also updates this script."""
    git("checkout", "-q", "-f", "-B", "main", "origin/main")
    git("clean", "-fdxq", "-e", "render_pc.log", "-e", ".render-pc", "-e", ".fetched", "-e", ".failed")


def make_next():
    """Script, voice and scene of the next reel, if there is room in the stock. True when one is ready to be rendered."""
    home()
    page("rendering")
    env = {"NEWTON_PC": "1", "CLAUDE_CONFIG_DIR": keys_pc.CLAUDE_HOME}
    say("Writing the script, voice and 3D scene of the next reel, if one is needed (about 30 minutes)")
    subprocess.run([sys.executable, "write.py"], cwd=ROOT, env={**os.environ, **keys, **env})  # a writing problem must not stop what is already written
    fd, out = tempfile.mkstemp()
    os.close(fd)
    try:
        if not build("prepare", GITHUB_OUTPUT=out, **env):
            say("That did not work. The reason is on the Newton Reels page.")
            open(os.path.join(ROOT, ".failed"), "w").close()
            return False
        with open(out, encoding="utf-8") as f:
            got = dict(ln.split("=", 1) for ln in f.read().splitlines())
    finally:
        os.remove(out)
    if not got.get("id"):
        return False
    folder = os.path.join("episodes", got["folder"])
    for d in ("tools/node_modules", "stills", "out"):
        shutil.rmtree(os.path.join(ROOT, folder, d), ignore_errors=True)
    git("checkout", "-q", "--detach")
    git("add", "-f", folder)  # -f: the voice is ignored on main
    git(*BOT, "commit", "-q", "-m", got["folder"])
    git("push", "-q", "-f", "origin", f"HEAD:refs/heads/render/{got['id']}")
    git("update-ref", f"refs/remotes/origin/render/{got['id']}", "HEAD")
    return True


def waiting():
    """Entry ids that are prepared and not rendered yet, oldest first."""
    ready = made()
    return [id for id in refs("remotes/origin/render") if id not in ready]


def idle():
    """True when nobody uses the PC: no input for a while, and no full-screen film, game or presentation."""
    if os.name != "nt":
        return True
    class Last(ctypes.Structure):
        _fields_ = [("size", ctypes.c_uint), ("time", ctypes.c_uint)]
    last, state = Last(ctypes.sizeof(Last)), ctypes.c_int()
    ctypes.windll.user32.GetLastInputInfo(ctypes.byref(last))
    away = (ctypes.windll.kernel32.GetTickCount() - last.time) % 2 ** 32 / 1000  # both counters start again after 49 days
    ctypes.windll.shell32.SHQueryUserNotificationState(ctypes.byref(state))
    return away >= IDLE and state.value not in (2, 3, 4)


def render(folder):
    """Renders, joins and mixes one prepared folder; returns the finished film."""
    from build import assemble, piece, run
    npm = shutil.which("npm") or "npm"  # npm.cmd on Windows
    run([npm, "ci", "--prefer-offline", "--no-audit", "--no-fund"], os.path.join(folder, "tools"))  # the same two packages every time: from npm's cache when offline
    pieces = os.path.join(folder, "out", "pieces")
    os.makedirs(pieces, exist_ok=True)
    for i in range(4):  # one at a time: several at once stall the graphics card
        for left in (2, 1, 0):  # now and then Chrome crashes in the middle of a piece
            try:
                run(["node", "tools/render.mjs", ".", "video", "--fps", "60", "--q", "ssaa=1.5", "--workers", "1", *piece(folder, 4, i).split(),
                     "--out", os.path.join(pieces, f"{i}.mp4")], folder, timeout=3600)
                break
            except (RuntimeError, subprocess.TimeoutExpired):
                if not left:
                    raise
                time.sleep(15)
        say(f"  part {i + 1} of 4 is ready")
    say("  adding the sound")
    final = assemble(folder, pieces)
    if os.path.getsize(final) > LIMIT:
        small = final[:-4] + "-small.mp4"
        run(["ffmpeg", "-y", "-loglevel", "error", "-i", final, "-c:v", "libx264", "-crf", "20", "-maxrate", "9M", "-bufsize", "18M", "-preset", "slow",
             "-c:a", "copy", "-movflags", "+faststart", small], folder)
        os.replace(small, final)
    return final


def one(id):
    git("checkout", "-q", "-f", "--detach", f"origin/render/{id}")
    name = git("log", "-1", "--format=%s")  # the commit is named after its folder
    say("Making: " + name.split("-", 1)[-1].replace("-", " "))
    try:
        final = render(os.path.join(ROOT, "episodes", name))
        git("add", "-f", os.path.relpath(final, ROOT))
        say("Finished.")
    except Exception as e:  # the client sees the reason on the page and can tap Build again
        say("It did not work. The reason goes to the Newton Reels page.")
        print(e, flush=True)
        with open(os.path.join(ROOT, "RENDER_ERROR.txt"), "w", encoding="utf-8") as f:
            f.write(f"Rendering on the office PC failed: {e}"[:400])
        git("add", "-f", "RENDER_ERROR.txt")
    git(*BOT, "commit", "-q", "-m", name)
    git("branch", "-f", f"out/{id}")


def main(now=False):
    lock = socket.socket()
    try:
        lock.bind(("127.0.0.1", 47613))  # one render at a time; freed by Windows if the script dies
    except OSError:
        if now:
            say("A reel is already being made. Nothing more to do.")
        return
    free = now or idle()
    if not free and fresh(".fetched", STOCK_UP) and all(made().values()):
        return  # in use and nothing to send: not even the network is touched
    online = fetch()
    if online:
        send()
    if not free:
        return
    if os.name == "nt":
        ctypes.windll.kernel32.SetThreadExecutionState(0x80000001)  # no sleep while working
        ctypes.windll.kernel32.SetPriorityClass(ctypes.c_void_p(-1), 0x4000)  # below normal, also for everything it starts: other programs go first
        os.environ.setdefault("CHROME", next((c for c in CHROMES if os.path.exists(c)), ""))
    page()
    first = True
    while first or now or idle():  # somebody is back: the rest waits
        first = False
        ids = waiting()
        if ids:
            page("rendering")
            one(ids[0])
            online = fetch()
            if online:
                send()
            else:
                say("No internet: the video is safe on this PC and is uploaded when you are online again.")
            page()
        elif not (online and keys and (now or not fresh(".failed", PAUSE)) and make_next()):
            break
    if now:
        say("The keys are not complete yet, so no new reel can be made. Click the icon again to go on." if not keys else "Please look at the page, then click the icon again." if fresh(".failed", 120) else "Nothing more to make: the stock is full, or no topic is waiting." if online else "Nothing more can be made without internet.")
    page()
    home()


if __name__ == "__main__":
    if not os.path.exists(os.path.join(ROOT, ".render-pc")):
        sys.exit("This resets its folder to GitHub's version. Run it only in the copy made for rendering (it has a file named .render-pc).")
    now = "--now" in sys.argv
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    keys = keys_pc.load()
    if now:
        if not keys and keys_pc.ask():
            keys = keys_pc.load()
        window = os.dup(1)
        log = open(os.path.join(ROOT, "render_pc.log"), "a", encoding="utf-8", errors="replace", buffering=1)
        for fd in (1, 2):
            os.dup2(log.fileno(), fd)
        sys.stdout = sys.stderr = log  # Python's own console objects do not survive the two lines above
        say("Newton Reels: you can keep working. Minimise this window, but do not close it while a reel is being made.")
    try:
        main(now)
    except subprocess.CalledProcessError as e:
        print(f"{time.strftime('%F %T')} {' '.join(e.cmd[:3])}: {(e.stderr or '').strip()[-300:]}", flush=True)
        if now:
            say("Something went wrong. It is tried again by itself; nothing is lost.")
        sys.exit(1)
    finally:
        if now:
            say("You can close this window.")
            os.system("pause >nul")
