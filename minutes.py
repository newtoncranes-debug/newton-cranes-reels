"""Tells the Newton Reels page how many free GitHub minutes are used and left this month.

GitHub's own billing numbers need the owner's login, so this adds up the running time of every workflow run, each rounded up
to a full minute, as GitHub bills them. Only the time since the repository became private counts: public ones are free.
Run by build.yml at every check. Needs GITHUB_TOKEN (read only) and REELS_TOKEN.
"""
import math
import os
from datetime import datetime, timezone

from publisher import http, site

LIMIT = 2000  # GitHub Free, private repositories; resets on the 1st (Pro: 3000)
BUILD = 35    # minutes of one reel on GitHub until this month has a real one to go by


def t(s):
    return datetime.fromisoformat(s.replace("Z", "+00:00"))


def count(runs, since, now, jobs=lambda r: []):
    """(minutes used, minutes of one built reel) from the workflow runs that started at or after `since`.
    jobs(run) gives the jobs of a long build: when GitHub renders, its machines run side by side and each one is billed."""
    mins = []
    for r in runs:
        if t(r["run_started_at"]) >= since:
            end = t(r["updated_at"]) if r["status"] == "completed" else now
            m = max(1, math.ceil((end - t(r["run_started_at"])).total_seconds() / 60))
            side = [j for j in jobs(r) if j.get("started_at") and j["conclusion"] != "skipped"] if r["name"] == "Build Newton Reel" and m >= 10 else []
            mins.append((r["name"], sum(max(1, math.ceil(((t(j["completed_at"]) if j["completed_at"] else now) - t(j["started_at"])).total_seconds() / 60)) for j in side) or m))
    built = [m for name, m in mins if name == "Build Newton Reel" and 10 <= m < 120]  # without the rare renders on GitHub
    return sum(m for _, m in mins), round(sum(built) / len(built)) + 3 if built else BUILD


def report(private, runs, last, now, jobs=lambda r: []):
    month = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
    if not private:
        return {"private": False, "since": "", "updated": now.isoformat()}
    since = max(month, t(last["since"]) if last.get("since") else t(last["updated"]) if last.get("updated") else now)
    used, one = count(runs, since, now, jobs)
    left = max(0, LIMIT - used)
    return {"private": True, "since": since.isoformat(), "updated": now.isoformat(), "used": used, "left": left, "limit": LIMIT, "builds": left // one}


def main():
    now = datetime.now(timezone.utc)
    api = f"https://api.github.com/repos/{os.environ['GITHUB_REPOSITORY']}"
    head = {"Authorization": f"Bearer {os.environ['GITHUB_TOKEN']}"}
    private, runs = http("GET", api, headers=head)["private"], []
    for page in range(1, 11) if private else ():
        got = http("GET", f"{api}/actions/runs", headers=head, params={"per_page": 100, "page": page, "created": f">={now:%Y-%m}-01"})["workflow_runs"]
        runs += got
        if len(got) < 100:
            break
    data = report(private, runs, site("bot_minutes") or {}, now, lambda r: http("GET", r["jobs_url"], headers=head, params={"per_page": 100})["jobs"])
    site("bot_minutes", "POST", json=data)
    print(f"::notice::GitHub minutes: {data['used']} used, {data['left']} left" if private else "::notice::GitHub minutes: free, the repository is public")


if __name__ == "__main__":
    main()
