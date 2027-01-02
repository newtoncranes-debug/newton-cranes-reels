"""Renders the daily reels on the office PC, because GitHub's free minutes for a private repository are not enough.

GitHub prepares a reel (voice and scene) and pushes it as branch render/<entry id>. This script, started every few
minutes by Windows Task Scheduler from its own copy of the repository, renders it, mixes the sound and pushes the
finished film as branch done/<entry id>. That push starts done.yml, which uploads the preview to the site.
No site password is needed here: only the git login of this PC. Log: render_pc.log next to this file.
"""
import ctypes
import os
import shutil
import socket
import subprocess
import sys
import time

ROOT = os.path.dirname(os.path.abspath(__file__))
CHROMES = (r"C:\Program Files\Google\Chrome\Application\chrome.exe", r"C:\Program Files (x86)\Google\Chrome\Application\chrome.exe")
LIMIT = 95 * 2 ** 20  # GitHub refuses files over 100 MB


def git(*a):
    return subprocess.run(["git", *a], cwd=ROOT, check=True, capture_output=True, text=True, errors="replace").stdout.strip()


def waiting():
    """Entry ids that are prepared and not rendered yet, oldest first."""
    refs = git("for-each-ref", "--sort=committerdate", "--format=%(refname:lstrip=3)", "refs/remotes/origin/render", "refs/remotes/origin/done").split()
    done = {r[5:] for r in refs if r.startswith("done/")}
    return [r[7:] for r in refs if r.startswith("render/") and r[7:] not in done]


def render(folder):
    """Renders, joins and mixes one prepared folder; returns the finished film."""
    from build import assemble, piece, run
    npm = shutil.which("npm") or "npm"  # npm.cmd on Windows
    run([npm, "ci", "--no-audit", "--no-fund"], os.path.join(folder, "tools"))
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
    final = assemble(folder, pieces)
    if os.path.getsize(final) > LIMIT:
        small = final[:-4] + "-small.mp4"
        run(["ffmpeg", "-y", "-loglevel", "error", "-i", final, "-c:v", "libx264", "-crf", "20", "-maxrate", "9M", "-bufsize", "18M", "-preset", "slow",
             "-c:a", "copy", "-movflags", "+faststart", small], folder)
        os.replace(small, final)
    return final


def one(id):
    from build import entry_id, episodes
    print(time.strftime("%F %T"), "rendering", id, flush=True)
    git("checkout", "-q", "-f", "--detach", f"origin/render/{id}")
    try:
        final = render(next(f for f in episodes().values() if entry_id(f) == id))
        git("add", "-f", os.path.relpath(final, ROOT))
    except Exception as e:  # the client sees the reason on the page and can tap Build again
        print("failed:", e, flush=True)
        with open(os.path.join(ROOT, "RENDER_ERROR.txt"), "w", encoding="utf-8") as f:
            f.write(f"Rendering on the office PC failed: {e}"[:400])
        git("add", "-f", "RENDER_ERROR.txt")
    git("-c", "user.name=reels-bot", "-c", "user.email=41898282+github-actions[bot]@users.noreply.github.com", "commit", "-q", "-m", f"rendered {id}")
    git("push", "-q", "-f", "origin", f"HEAD:refs/heads/done/{id}")
    print(time.strftime("%F %T"), "handed over", id, flush=True)


def main():
    lock = socket.socket()
    try:
        lock.bind(("127.0.0.1", 47613))  # one render at a time; freed by Windows if the script dies
    except OSError:
        return
    git("fetch", "-q", "--prune", "origin")
    ids = waiting()
    if os.name == "nt" and ids:
        ctypes.windll.kernel32.SetThreadExecutionState(0x80000001)  # no sleep while rendering
        os.environ.setdefault("CHROME", next((c for c in CHROMES if os.path.exists(c)), ""))
    for id in ids:
        one(id)
    git("checkout", "-q", "-f", "-B", "main", "origin/main")  # also brings in a newer version of this script
    git("clean", "-fdxq", "-e", "render_pc.log", "-e", ".render-pc")


if __name__ == "__main__":
    if not os.path.exists(os.path.join(ROOT, ".render-pc")):
        sys.exit("This resets its folder to GitHub's version. Run it only in the copy made for rendering (it has a file named .render-pc).")
    try:
        main()
    except subprocess.CalledProcessError as e:
        sys.exit(f"{time.strftime('%F %T')} {' '.join(e.cmd[:3])}: {(e.stderr or '').strip()[-300:]}")
