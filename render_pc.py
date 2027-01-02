"""Renders the daily reels on the office PC, because GitHub's free minutes for a private repository are not enough.

GitHub prepares a reel (voice and scene) and pushes it as branch render/<entry id>. This script renders it, mixes the
sound and pushes the finished film as branch done/<entry id>. That push starts done.yml, which uploads the preview to
the site. No site password is needed here: only the git login of this PC.

Two ways to start it, both from its own copy of the repository:
- Windows Task Scheduler, every 10 minutes: it ends at once while somebody uses the PC.
- "Render reels now" on the desktop (--now): starts right away, also without internet, with what was fetched before.
  A film made offline stays here as local branch out/<entry id> and is sent when the PC is online again.
Log: render_pc.log next to this file.
"""
import ctypes
import json
import os
import shutil
import socket
import subprocess
import sys
import time
import urllib.request

ROOT = os.path.dirname(os.path.abspath(__file__))
CHROMES = (r"C:\Program Files\Google\Chrome\Application\chrome.exe", r"C:\Program Files (x86)\Google\Chrome\Application\chrome.exe")
PAGE = "https://vishalviswan.pro/newton-reels/api.php?a=pc&doing="
ASKED = 3 * 3600  # seconds a press of "Render now" on the page counts, long enough for GitHub to prepare a reel first
IDLE = 10 * 60  # seconds without mouse or keyboard before a render may start by itself; a started one is finished
STOCK_UP = 3 * 3600  # seconds between downloads of prepared reels while the PC is in use, so that there is work when it is offline
LIMIT = 95 * 2 ** 20  # GitHub refuses files over 100 MB
BOT = ("-c", "user.name=reels-bot", "-c", "user.email=41898282+github-actions[bot]@users.noreply.github.com")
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
    """Tells the page what this PC does; returns when "Render now" was last pressed (0: never, or no connection)."""
    try:
        with urllib.request.urlopen(PAGE + doing, timeout=10) as r:
            return int(json.load(r)["pressed"])
    except (OSError, ValueError, KeyError):
        return 0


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


def send():
    """Sends finished films. Call after fetch()."""
    for id in [id for id, sent in made().items() if not sent]:
        git("push", "-q", "-f", "origin", f"out/{id}:refs/heads/done/{id}")
        git("update-ref", f"refs/remotes/origin/done/{id}", f"out/{id}")
        say("Sent. It appears on the Newton Reels page in a few minutes.")


def waiting():
    """Entry ids that are prepared and not rendered yet, oldest first."""
    ready = made()
    return [id for id in refs("remotes/origin/render") if id not in ready]


def prepare_one(mark):
    """Asks GitHub to prepare the next reel now instead of at its next check, once per mark: a new commit on branch build-now starts build.yml."""
    path = os.path.join(ROOT, ".render-now")
    if os.path.exists(path) and open(path).read() == str(mark):
        return
    new = git(*BOT, "commit-tree", "origin/main^{tree}", "-p", "origin/main", "-m", f"Render now {mark}")
    git("push", "-q", "-f", "origin", f"{new}:refs/heads/build-now")
    with open(path, "w") as f:
        f.write(str(mark))
    print(time.strftime("%F %T"), "asked GitHub to prepare the next reel", flush=True)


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
    ids = waiting()
    if os.name == "nt" and ids:
        ctypes.windll.kernel32.SetThreadExecutionState(0x80000001)  # no sleep while rendering
        ctypes.windll.kernel32.SetPriorityClass(ctypes.c_void_p(-1), 0x4000)  # below normal, also for everything it starts: other programs go first
        os.environ.setdefault("CHROME", next((c for c in CHROMES if os.path.exists(c)), ""))
    pressed = page()
    if online and not ids and (now or time.time() - pressed < ASKED):
        prepare_one(f"icon {int(time.time()) // 3600}" if now else pressed)
    if now and not ids:
        say("No reel is waiting. GitHub was asked to prepare the next one if there is room in the stock (about 30 minutes)." if online
            else "No reel is waiting on this PC, and there is no internet to get one.")
        say("It is then made by itself when nobody uses the PC, or click the icon again.")
    for n, id in enumerate(ids):
        if n and not now and not idle():  # somebody is back: the rest waits
            break
        page("rendering")
        one(id)
        if fetch():
            send()
        else:
            say("No internet: the video is safe on this PC and is sent when you are online again.")
        page()
    git("checkout", "-q", "-f", "-B", "main", "origin/main")  # also brings in a newer version of this script
    git("clean", "-fdxq", "-e", "render_pc.log", "-e", ".render-pc", "-e", ".render-now", "-e", ".fetched")


if __name__ == "__main__":
    if not os.path.exists(os.path.join(ROOT, ".render-pc")):
        sys.exit("This resets its folder to GitHub's version. Run it only in the copy made for rendering (it has a file named .render-pc).")
    now = "--now" in sys.argv
    if now:
        window = os.dup(1)
        log = open(os.path.join(ROOT, "render_pc.log"), "a", encoding="utf-8")
        for fd in (1, 2):
            os.dup2(log.fileno(), fd)
        say("Newton Reels: you can keep working or minimise this window. Please do not close it while a reel is being made.")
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
