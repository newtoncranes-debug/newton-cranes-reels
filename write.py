"""Newton Reels writer: fills in title, description, script and animation steps for the next planned topics on
vishalviswan.pro, and proposes new topics when the list runs low. The client reads them there before they are built.

Run before each build, on the office PC (render_pc.py) or on GitHub (build.yml). Needs REELS_TOKEN and CLAUDE_CODE_OAUTH_TOKEN.
"""
import json
import os
import subprocess
import tempfile

from build import EPS, episode_label
from publisher import notify, site

AHEAD = 3           # the first this-many waiting entries have their text ready to read
LOW = 5             # fewer waiting entries than this: propose more topics
MORE = 10
LAST_EPISODE = 29   # numbers used by films made before the site wrote the scripts
BRAND = "Engineering the Movement"
FAILED = "Writing failed"  # such an entry waits for "New script" instead of using up Claude every run
LIMITS = {"topic": 100, "description": 5000, "script": 5000, "steps": 5000}


def claude(prompt, name):
    """The text of the file `name` that Claude writes."""
    with tempfile.TemporaryDirectory() as tmp:
        r = subprocess.run(["claude", "-p", "--permission-mode", "acceptEdits", "--allowedTools", "Read Write",
                            "--add-dir", EPS, "--max-turns", "20"], cwd=tmp, timeout=15 * 60, input=prompt,
                           capture_output=True, text=True, encoding="utf-8", errors="replace")
        path = os.path.join(tmp, name)
        if r.returncode or not os.path.exists(path):
            raise RuntimeError(f"Claude wrote no {name} (exit {r.returncode}): {(r.stdout or r.stderr).strip()[-300:]}")
        with open(path, encoding="utf-8") as f:
            return f.read()


def check(short):
    """The four fields, cleaned; raises when the site or the builder could not use them."""
    out = {k: str(short.get(k, "")).strip() for k in LIMITS}
    for k, most in LIMITS.items():
        if not out[k] or len(out[k]) > most:
            raise ValueError(f"{k} is empty or over {most} characters")
    if any(c in out["topic"] + out["description"] for c in "<>"):
        raise ValueError("< or > in the title or description")
    lines = [ln for ln in out["script"].split("\n") if ln.strip()]
    if len(lines) < 6 or BRAND not in lines[-1]:
        raise ValueError("the script is too short or does not end with the brand line")
    return out


def write(e, number, titles):
    title = e["topic"].lstrip("★ ")
    prompt = open(os.path.join(EPS, "WRITER.md"), encoding="utf-8").read().format(
        topic=title, note=e.get("note") or "", titles="\n".join(titles), eps=EPS.replace("\\", "/"),
        number=number or "none: nothing about episodes appears anywhere",
        title_end=f', then " | Episode {number}"' if number else "",
        welcome=f"Then: Welcome to Episode {number} of our series, where we explore how machines work and discover the "
                "engineering behind them! " if number else "")
    return check(json.loads(claude(prompt, "short.json")))


def more_topics(titles):
    text = claude(
        f"Propose {MORE} new topics for a series of 50-second animated Shorts by a crane maker about cranes and the machines "
        "and engineering around them. Each is a question a non-engineer would stop for, that can be shown with a crane "
        "animation and a simple worked calculation. Every second one is a surprising or curiosity question about how cranes "
        "solve a real job: start those lines with ★. No two ★ lines in a row. No topic about a crane tipping over. "
        "Write the file topics.txt in the current folder, one topic per line, max 90 characters, nothing else. "
        "Not these again:\n" + "\n".join(titles), "topics.txt")
    return "\n".join(ln.strip() for ln in text.split("\n") if ln.strip())


def main():
    queue = site("bot_list")
    waiting = [e for e in queue if e["status"] in ("planned", "queued")]
    titles = [e["topic"] for e in queue]
    number = max([LAST_EPISODE] + [episode_label(e) for e in queue if e.get("script")])
    failed = []
    for e in waiting[:AHEAD]:
        if e["status"] != "planned" or e.get("note", "").startswith(FAILED):
            continue
        # a rewrite keeps its number; ★ topics and unnumbered job stories never get one
        mine = episode_label(e) if e.get("script") else 0 if e["topic"].startswith("★") else number + 1
        try:
            short = write(e, mine, titles)
        except (RuntimeError, ValueError, subprocess.TimeoutExpired) as ex:
            site("bot_status", "POST", json={"id": e["id"], "status": "planned", "note": f"{FAILED}: {ex}"[:500]})
            failed.append(f"{e['topic']}: {ex}")
            continue
        site("bot_write", "POST", json={"id": e["id"], **short})
        number = max(number, mine)
        print("Wrote:", short["topic"])
    if waiting and len(waiting) < LOW:  # an empty list means the client has not started one, or emptied it on purpose
        site("bot_plan", "POST", json={"topics": more_topics(titles)})
    if failed:
        notify("Newton Reels could not write a script. " + " | ".join(failed)[:800], error=True)


if __name__ == "__main__":
    main()
