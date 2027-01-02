"""Newton Cranes: publish videos from a Google Drive folder as Instagram Reels, one a day at 05:30 IST.

Runs on GitHub Actions twice a day (see .github/workflows/publish.yml): at 05:30 IST one new reel goes to
YouTube and Instagram together. The 17:30 IST run retries what failed; with "post_leftovers" on in config.json it also
posts one older reel, already on YouTube, to Instagram.
The queue and history live in state.json, which the workflow commits back after each run.
"""
import json
import os
import re
import subprocess
import sys
import tempfile
import time
from datetime import datetime, timedelta, timezone

import requests

IST = timezone(timedelta(hours=5, minutes=30))  # India has no daylight saving
SLOTS = [(5, 30), (17, 30)]
ROOT = os.path.dirname(os.path.abspath(__file__))
STATE_PATH = os.path.join(ROOT, "state.json")
DRIVE = "https://www.googleapis.com/drive/v3"
YT = "https://www.googleapis.com/youtube/v3"
DRY_RUN = os.environ.get("DRY_RUN", "false").lower() == "true"
MANUAL = os.environ.get("GITHUB_EVENT_NAME") == "workflow_dispatch"  # the "Run workflow" button ignores the daily limit
MAX_ATTEMPTS = 3          # failed slots before a video is moved to Failed/
FALLBACK_AFTER = timedelta(hours=24)  # wait this long for a YouTube match before using the filename as caption


class ApiError(Exception):
    pass


class BadVideo(Exception):
    pass


# ---------------------------------------------------------------- small helpers

def now():
    return datetime.now(IST)


def parse_time(s):
    return datetime.fromisoformat(s.replace("Z", "+00:00"))


def norm(s):
    s = re.sub(r"#\w+", "", s or "")
    return re.sub(r"[^a-z0-9]+", " ", s.lower()).strip()


def file_stem(name):
    """File name without extension(s); Windows often hides extensions, so 'x.mp4.mp4' happens."""
    return re.sub(r"(\.(mp4|mov|m4v))+$", "", name, flags=re.I)


def parse_duration(iso):
    """YouTube ISO-8601 duration (PT1M5S) -> seconds."""
    m = re.fullmatch(r"P(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?)?", iso)
    d, h, mi, s = (int(x or 0) for x in m.groups())
    return d * 86400 + h * 3600 + mi * 60 + s


def http(method, url, retries=3, **kw):
    """Request with retry on network errors, 429 and 5xx. Returns parsed JSON."""
    kw.setdefault("timeout", (15, 120))  # (connect, read): an unreachable host fails in seconds, not minutes
    r = None
    for i in range(retries):
        try:
            r = requests.request(method, url, **kw)
            if r.status_code < 500 and r.status_code != 429:
                break
        except requests.RequestException:
            if i == retries - 1:
                raise
        if i < retries - 1:
            time.sleep(5 * 3 ** i)
    if not r.ok:  # query string stripped so keys/tokens never reach logs
        raise ApiError(f"{method} {url.split('?')[0]} -> {r.status_code}: {r.text[:500]}")
    return r.json() if r.content else {}


_notified_error = False


def notify(text, error=False):
    global _notified_error
    _notified_error |= error
    text = ("[DRY RUN] " if DRY_RUN else "") + ("❌ " if error else "") + text
    print("NOTIFY:", text)
    if os.environ.get("GITHUB_ACTIONS"):  # shows on the public run page, readable without signing in
        print(f"::{'error' if error else 'notice'}::" + text.replace("\n", " | "))
    tok, chat = os.environ.get("TELEGRAM_BOT_TOKEN"), os.environ.get("TELEGRAM_CHAT_ID")
    if tok and chat:
        try:
            requests.post(f"https://api.telegram.org/bot{tok}/sendMessage",
                          data={"chat_id": chat, "text": text, "disable_web_page_preview": "true"}, timeout=30)
        except requests.RequestException as e:
            print("Telegram failed:", e)


def notify_once(item, key, text, error=False):
    """Avoid repeating the same warning every run."""
    sent = item.setdefault("notes_sent", [])
    if key not in sent:
        sent.append(key)
        notify(text, error)


# ---------------------------------------------------------------- captions

SPAM = re.compile(r"https?://|www\.|subscribe|like (and|&) share|hit the bell|follow us|comment below|^\s*\d{1,2}:\d{2}",
                  re.I)


def build_caption(title, description, cfg):
    title = re.sub(r"\s+", " ", re.sub(r"#\w+", "", title)).strip()
    para = ""
    for block in re.split(r"\n\s*\n", description or ""):
        text = " ".join(l for l in block.splitlines() if not SPAM.search(l))
        text = re.sub(r"\s+", " ", re.sub(r"#\w+", "", text)).strip()
        if len(text) >= 20 and norm(text) != norm(title):
            para = text
            break
    if len(para) > 300:
        cut = para[:300]
        end = max(cut.rfind(". "), cut.rfind("! "), cut.rfind("? "))
        para = cut[:end + 1] if end > 100 else cut.rsplit(" ", 1)[0] + "…"
    haystack = f"{title} {description}".lower()
    tags = list(cfg["hashtags"]) + [t for k, t in cfg["keyword_hashtags"].items() if k in haystack]
    tags = list(dict.fromkeys(tags))[:min(cfg["max_hashtags"], 30)]
    return "\n\n".join(p for p in (title, para, " ".join(tags)) if p)[:2200]


# ---------------------------------------------------------------- matching Drive file <-> YouTube video

def match(item, videos, used):
    """Returns (video, None) or (None, reason why not)."""
    free = [v for v in videos if v["id"] not in used]
    stem = norm(file_stem(item["name"]))
    by_name = [v for v in free if norm(v["title"]) == stem]
    if len(by_name) == 1:
        return by_name[0], None
    partial = [v for v in free if len(stem) >= 10 and stem in norm(v["title"])]
    if not by_name and len(partial) == 1:
        return partial[0], None
    if item.get("duration") is None:
        return None, "Google Drive has not finished processing the video yet"
    cands = [v for v in free if abs(v["duration"] - item["duration"]) <= 1.5]
    if len(cands) == 1:
        return cands[0], None
    if not cands:
        return None, "no YouTube video of the same length found"
    created = parse_time(item["created"])
    near = [v for v in cands if abs(parse_time(v["published"]) - created) <= timedelta(days=3)]
    if len(near) == 1:
        return near[0], None
    return None, f"{len(cands)} YouTube videos have the same length; rename the file to the exact YouTube title"


# ---------------------------------------------------------------- scheduling

def posted_today(state, field):
    """True when a scheduled run has nothing left to do today for that platform (field: published_at or youtube_at)."""
    today = now().date().isoformat()
    return not MANUAL and any(i.get(field, "").startswith(today) for i in state["videos"].values())


def is_new(item):
    """On YouTube since today (or not yet), so its Instagram copy goes out now. Older ones are leftovers."""
    return bool(item.get("site_id")) and (not item.get("youtube_id")
                                          or item.get("youtube_at", "").startswith(now().date().isoformat()))


def slot_wait_seconds(t):
    """Seconds until a slot that starts within the next 15 minutes; 0 means publish now."""
    for day in (0, 1):
        for h, m in SLOTS:
            slot = (t + timedelta(days=day)).replace(hour=h, minute=m, second=0, microsecond=0)
            if t <= slot <= t + timedelta(minutes=15):
                return (slot - t).total_seconds()
    return 0


# ---------------------------------------------------------------- video checks

def probe(path):
    out = subprocess.run(["ffprobe", "-v", "error", "-print_format", "json", "-show_format", "-show_streams", path],
                         capture_output=True, text=True)
    if out.returncode:
        raise BadVideo("file is unreadable or corrupted: " + out.stderr[:300])
    return json.loads(out.stdout)


def fps_of(stream):
    num, _, den = stream.get("avg_frame_rate", "0/1").partition("/")
    return float(num) / float(den) if float(den or 0) else 0.0


def problems(p):
    """Instagram Reels spec issues that a re-encode fixes. Raises BadVideo for unfixable files."""
    v = next((s for s in p.get("streams", []) if s.get("codec_type") == "video"), None)
    a = next((s for s in p.get("streams", []) if s.get("codec_type") == "audio"), None)
    fmt = p.get("format", {})
    if not v:
        raise BadVideo("file has no video stream")
    dur = float(fmt.get("duration", 0))
    if not 3 <= dur <= 900:
        raise BadVideo(f"duration {dur:.1f}s is outside Instagram's 3 s–15 min range")
    issues = []
    if "mp4" not in fmt.get("format_name", "") and "mov" not in fmt.get("format_name", ""):
        issues.append("container " + fmt.get("format_name", "?"))
    if v.get("codec_name") not in ("h264", "hevc"):
        issues.append("video codec " + str(v.get("codec_name")))
    if v.get("pix_fmt") not in ("yuv420p", "yuvj420p"):  # yuvj = full-range 4:2:0, common from phones; Instagram accepts it
        issues.append("pixel format " + str(v.get("pix_fmt")))
    if not 23 <= fps_of(v) <= 30.5:  # above 30 fps Instagram's re-encode spreads its bitrate over twice the frames: blocky
        issues.append(f"frame rate {fps_of(v):.2f}")
    if int(v.get("width", 0)) > 1920:
        issues.append(f"width {v.get('width')}")
    if a and (a.get("codec_name") != "aac" or int(a.get("sample_rate", 0)) > 48000):
        issues.append("audio " + str(a.get("codec_name")))
    if int(fmt.get("size", 0)) > 300_000_000:
        issues.append("file larger than 300 MB")
    if int(fmt.get("bit_rate", 0)) > 25_000_000:
        issues.append("bitrate above 25 Mbps")
    return issues


def ensure_compatible(path, force=False):
    """force: re-encode a file that passes the checks anyway, because Instagram already refused it (ProcessingFailedError)."""
    issues = problems(probe(path)) or (["Instagram refused the original before"] if force else [])
    if not issues:
        return path  # upload the original untouched
    print("Re-encoding because:", ", ".join(issues))
    fps = fps_of(next(s for s in probe(path)["streams"] if s["codec_type"] == "video"))
    out = path + ".fixed.mp4"
    cmd = ["ffmpeg", "-y", "-v", "error", "-i", path, "-map", "0:v:0", "-map", "0:a:0?", "-map_metadata", "-1",
           "-vf", "scale='min(1920,iw)':-2",
           "-c:v", "libx264", "-crf", "15", "-preset", "slow", "-pix_fmt", "yuv420p", "-maxrate", "20M", "-bufsize", "40M",
           "-c:a", "aac", "-b:a", "128k", "-ar", "48000", "-ac", "2", "-movflags", "+faststart"]
    if not 23 <= fps <= 30.5:
        cmd += ["-r", "30"]
    r = subprocess.run(cmd + [out], capture_output=True, text=True)
    if r.returncode:
        raise BadVideo("re-encode failed: " + r.stderr[:300])
    left = problems(probe(out))
    if left:
        raise BadVideo("still incompatible after re-encode: " + ", ".join(left))
    return out


# ---------------------------------------------------------------- Google Drive

class Drive:
    def __init__(self, sa_json):
        from google.auth.transport.requests import Request
        from google.oauth2 import service_account
        creds = service_account.Credentials.from_service_account_info(
            json.loads(sa_json), scopes=["https://www.googleapis.com/auth/drive"])
        creds.refresh(Request())
        self.h = {"Authorization": f"Bearer {creds.token}"}

    def list(self, folder):
        files, page = [], None
        while True:
            d = http("GET", f"{DRIVE}/files", headers=self.h, params={
                "q": f"'{folder}' in parents and trashed=false and mimeType contains 'video/'",
                "fields": "nextPageToken,files(id,name,createdTime,md5Checksum,videoMediaMetadata(durationMillis))",
                "pageSize": 100, "pageToken": page, "supportsAllDrives": True, "includeItemsFromAllDrives": True})
            files += d.get("files", [])
            page = d.get("nextPageToken")
            if not page:
                return files

    def download(self, file_id, path):
        with requests.get(f"{DRIVE}/files/{file_id}", headers=self.h, params={"alt": "media", "supportsAllDrives": True},
                          stream=True, timeout=600) as r:
            if not r.ok:
                raise BadVideo(f"Drive download failed ({r.status_code})")
            with open(path, "wb") as f:
                for chunk in r.iter_content(1 << 20):
                    f.write(chunk)

    def move(self, file_id, src, dst):
        if not DRY_RUN:
            http("PATCH", f"{DRIVE}/files/{file_id}", headers=self.h,
                 params={"addParents": dst, "removeParents": src, "supportsAllDrives": True})


# ---------------------------------------------------------------- YouTube

def youtube_uploads(key, channel_id, limit=1000):
    ch = http("GET", f"{YT}/channels", params={"part": "contentDetails", "id": channel_id, "key": key})
    if not ch.get("items"):
        raise ApiError("YouTube channel not found; check youtube_channel_id in config.json")
    playlist = ch["items"][0]["contentDetails"]["relatedPlaylists"]["uploads"]
    ids, page = [], None
    while len(ids) < limit:
        d = http("GET", f"{YT}/playlistItems", params={
            "part": "contentDetails", "playlistId": playlist, "maxResults": 50, "pageToken": page, "key": key})
        ids += [i["contentDetails"]["videoId"] for i in d.get("items", [])]
        page = d.get("nextPageToken")
        if not page:
            break
    videos = []
    for i in range(0, len(ids), 50):
        d = http("GET", f"{YT}/videos", params={"part": "snippet,contentDetails", "id": ",".join(ids[i:i + 50]), "key": key})
        for v in d.get("items", []):
            videos.append({"id": v["id"], "title": v["snippet"]["title"], "description": v["snippet"]["description"],
                           "published": v["snippet"]["publishedAt"],
                           "duration": parse_duration(v["contentDetails"]["duration"])})
    return videos


# ---------------------------------------------------------------- Instagram

class Instagram:
    def __init__(self, token, user_id, version):
        self.tok, self.ig, self.g = token, user_id, f"https://graph.facebook.com/{version}"

    def username(self):
        return http("GET", f"{self.g}/{self.ig}", params={"fields": "username", "access_token": self.tok})["username"]

    def recent_posts(self):
        return http("GET", f"{self.g}/{self.ig}/media", params={
            "fields": "caption,timestamp,permalink,media_product_type", "limit": 50, "access_token": self.tok}).get("data", [])

    def upload(self, path, caption):
        """Upload with fresh containers on failure: Meta's upload host fails intermittently (ProcessingFailedError),
        so the second try lets Instagram download the file from the Newton Reels site instead."""
        ways = [self._upload_once, self._upload_by_link, self._upload_once]
        if DRY_RUN:
            ways = ways[1:]  # a dry run tests the backup way first, as it is rarely needed
        for i, way in enumerate(ways):
            try:
                return way(path, caption)
            except (ApiError, requests.RequestException) as e:
                if i == len(ways) - 1:
                    raise
                print(f"::warning::Instagram upload try {i + 1} ({way.__name__}) failed: {str(e)[:300]}")
                time.sleep(60)

    def _upload_by_link(self, path, caption):
        with open(path, "rb") as f:
            name = site("bot_link", "POST", data=f.read(), timeout=900)["name"]
        try:
            c = http("POST", f"{self.g}/{self.ig}/media", data={
                "media_type": "REELS", "video_url": f"{SITE.rsplit('/', 1)[0]}/links/{name}.mp4", "caption": caption,
                "share_to_feed": "true", "access_token": self.tok})
            cid = self._wait(c["id"])
        finally:
            try:
                site("bot_unlink", "POST", json={"name": name})
            except (ApiError, requests.RequestException) as e:
                print("Could not delete the temporary link (the site removes it at the next upload):", e)
        print("::notice::Instagram took the video by the backup link")
        return cid

    def _upload_once(self, path, caption):
        """Create a Reel container, upload the file, wait until Instagram finished processing. Returns container id."""
        c = http("POST", f"{self.g}/{self.ig}/media", data={
            "media_type": "REELS", "upload_type": "resumable", "caption": caption,
            "share_to_feed": "true", "access_token": self.tok})
        with open(path, "rb") as f:
            data = f.read()
        http("POST", c["uri"], data=data, timeout=900, headers={
            "Authorization": f"OAuth {self.tok}", "offset": "0", "file_size": str(len(data))})
        return self._wait(c["id"])

    def _wait(self, cid):
        deadline = time.time() + 20 * 60
        while time.time() < deadline:
            s = http("GET", f"{self.g}/{cid}", params={"fields": "status_code,status", "access_token": self.tok})
            if s.get("status_code") == "FINISHED":
                return cid
            if s.get("status_code") in ("ERROR", "EXPIRED"):
                raise ApiError("Instagram could not process the video: " + str(s.get("status")))
            time.sleep(20)
        raise ApiError("Instagram took longer than 20 minutes to process the video")

    def publish(self, container_id):
        m = http("POST", f"{self.g}/{self.ig}/media_publish", data={"creation_id": container_id, "access_token": self.tok})
        link = http("GET", f"{self.g}/{m['id']}", params={"fields": "permalink", "access_token": self.tok})
        return m["id"], link.get("permalink", "")


# ---------------------------------------------------------------- main flow

# ---------------------------------------------------------------- Newton Reels site (vishalviswan.pro) and YouTube upload

SITE = "https://vishalviswan.pro/newton-reels/api.php"


def site(action, method="GET", **kw):
    # extra retries (~3.5 min): some GitHub machines briefly can't reach Hostinger, and a lost status update
    # leaves the entry stuck
    return http(method, f"{SITE}?a={action}", retries=5, headers={"X-Reels-Token": os.environ.get("REELS_TOKEN", "").strip()}, **kw)


def site_status(item, status, **extra):
    if not DRY_RUN:
        site("bot_status", "POST", json={"id": item["site_id"], "status": status, **extra})


def site_download(entry_id, path):
    with requests.get(f"{SITE}?a=bot_video&id={entry_id}", headers={"X-Reels-Token": os.environ["REELS_TOKEN"].strip()},
                      stream=True, timeout=(15, 600)) as r:
        if not r.ok:
            raise BadVideo(f"download from the Newton Reels page failed ({r.status_code})")
        with open(path, "wb") as f:
            for chunk in r.iter_content(1 << 20):
                f.write(chunk)


def sync_site(state, cfg, entries):
    """Approved Newton Reels join the queue as 'site:<id>' items and go out at the next slot, like Drive videos."""
    items = state["videos"]
    for e in entries:
        key, old = "site:" + e["id"], items.get("site:" + e["id"])
        if old and old["status"] == "held" and e["status"] == "approved":  # approved by mistake: take it back
            site_status(old, "rejected", note="Held: approved by mistake. It was not posted.")
            old["status"] = "failed"  # so a later approval starts over
            continue
        if old and old["status"] == "queued" and not old.get("youtube_id") and e["status"] in ("planned", "queued", "ready", "rejected"):
            del items[key]  # the approval was taken back on the page before it was posted
            continue
        if e["status"] != "approved" or (old and old["status"] != "failed"):
            continue  # a failed one that was rebuilt and approved again starts over
        items[key] = {"name": e["topic"], "created": e["updated"], "status": "queued", "attempts": 0,
                      "site_id": e["id"], "title": e["topic"], "description": e["description"], "sort_key": e["updated"],
                      "caption": build_caption(e["topic"], e["description"], cfg)}


class YouTube:
    """Uploads to the channel with an OAuth refresh token made once by yt_auth.py."""

    def __init__(self):
        try:
            r = http("POST", "https://oauth2.googleapis.com/token", data={
                "client_id": os.environ["YT_CLIENT_ID"], "client_secret": os.environ["YT_CLIENT_SECRET"],
                "refresh_token": os.environ["YT_REFRESH_TOKEN"], "grant_type": "refresh_token"})
        except ApiError as e:
            raise ApiError(f"YouTube sign-in no longer works; run yt_auth.py again and update YT_REFRESH_TOKEN. {e}")
        self.h = {"Authorization": f"Bearer {r['access_token']}"}

    def upload(self, path, title, description):
        """Returns (video id, privacy YouTube actually set)."""
        meta = {"snippet": {"title": title[:100], "description": description[:5000], "categoryId": "27"},  # 27 = Education
                "status": {"privacyStatus": "public", "selfDeclaredMadeForKids": False}}
        r = requests.post("https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status",
                          headers={**self.h, "X-Upload-Content-Type": "video/mp4",
                                   "X-Upload-Content-Length": str(os.path.getsize(path))}, json=meta, timeout=60)
        if not r.ok:
            raise ApiError(f"YouTube upload start -> {r.status_code}: {r.text[:300]}")
        with open(path, "rb") as f:
            r = requests.put(r.headers["Location"], data=f, headers={**self.h, "Content-Type": "video/mp4"}, timeout=1800)
        if not r.ok:
            raise ApiError(f"YouTube upload -> {r.status_code}: {r.text[:300]}")
        v = r.json()
        return v["id"], v.get("status", {}).get("privacyStatus", "?")


def load_state():
    if os.path.exists(STATE_PATH):
        with open(STATE_PATH, encoding="utf-8") as f:
            return json.load(f)
    return {}


def save_state(state):
    if DRY_RUN:
        return
    with open(STATE_PATH, "w", encoding="utf-8") as f:
        json.dump(state, f, indent=2, ensure_ascii=False)
        f.write("\n")


def sync(state, cfg, drive, inbox_files, videos):
    """Add new Drive files to state, match them to YouTube videos and queue the ready ones."""
    items, folders = state["videos"], cfg["drive_folders"]
    by_id = {v["id"]: v for v in videos}
    md5s = {i.get("md5") for i in items.values()}

    for f in inbox_files:
        dur = f.get("videoMediaMetadata", {}).get("durationMillis")
        if f["id"] in items:
            old = items[f["id"]]
            if dur and old.get("duration") is None:
                old["duration"] = int(dur) / 1000
            if old["status"] == "failed":  # user moved it back from Failed/ to retry
                old.update(status="waiting", attempts=0, notes_sent=[])
            continue
        item = {"name": f["name"], "created": f["createdTime"], "md5": f.get("md5Checksum"),
                "duration": int(dur) / 1000 if dur else None, "status": "waiting", "attempts": 0}
        items[f["id"]] = item
        if item["md5"] and item["md5"] in md5s:
            item["status"] = "duplicate"
            drive.move(f["id"], folders["inbox"], folders["failed"])
            notify(f"Skipped duplicate file '{f['name']}' (same file already in the queue or published). Moved to Failed.")
        md5s.add(item["md5"])

    used = {i["youtube_id"] for i in items.values() if i.get("youtube_id")}
    for item in items.values():
        if item["status"] != "waiting":
            continue
        video = by_id.get(item.get("youtube_id"))  # manual override typed into state.json
        reason = None
        if not video:
            video, reason = match(item, videos, used)
        if video:
            used.add(video["id"])
            item.update(status="queued", youtube_id=video["id"], title=video["title"], sort_key=video["published"],
                        caption=build_caption(video["title"], video["description"], cfg))
        elif now() - parse_time(item["created"]) > FALLBACK_AFTER:
            title = re.sub(r"[_\-]+", " ", file_stem(item["name"]))
            item.update(status="queued", title=title, sort_key=item["created"], caption=build_caption(title, "", cfg))
            notify_once(item, "fallback", f"'{item['name']}': {reason}. Queued with a caption made from the file name.")
        else:
            print(f"Waiting: '{item['name']}': {reason} (uses file name as caption after 24 h)")

    # Remind about new YouTube Shorts whose original never reached Drive.
    started = parse_time(state["started_at"])
    for v in videos:
        age = now() - parse_time(v["published"])
        if (v["duration"] <= 180 and parse_time(v["published"]) > started and age > timedelta(hours=24)
                and v["id"] not in used and v["id"] not in state["reminded"]):
            state["reminded"].append(v["id"])
            notify(f"YouTube Short '{v['title']}' has no file in the Drive Inbox yet. Upload the original MP4 to publish it.")


def done(drive, fid, item, folders, outcome, note=""):
    """Files a finished video: Drive videos move to Published/Failed; Newton Reels update their entry on the site."""
    if not item.get("site_id"):
        drive.move(fid, folders["inbox"], folders[outcome])
        return
    yt = f"https://youtube.com/shorts/{item['youtube_id']}" if item.get("youtube_id") else ""
    if yt:  # already live on YouTube, so the entry stays published whatever Instagram did
        outcome, note = "published", ("On YouTube and Instagram." if outcome == "published" else f"On YouTube. Instagram: {note}")
    try:
        site_status(item, outcome, note=note, youtube_url=yt)
    except (ApiError, requests.RequestException) as e:
        print("Could not update the Newton Reels page:", e)


def ig_order(state):
    """Sort key for (id, item) pairs: reels put first on the Newton Reels page, then oldest first."""
    first = state.get("instagram_first", [])
    return lambda x: (first.index(x[0]) if x[0] in first else len(first), x[1]["sort_key"])


def push_instagram(state, paused):
    """Shows the Instagram queue and the posted reels on the Newton Reels page."""
    if DRY_RUN or not os.environ.get("REELS_TOKEN"):
        return
    videos = state["videos"].items()
    queue = sorted((x for x in videos if x[1]["status"] == "queued"),
                   key=lambda x: (not is_new(x[1]), ig_order(state)(x)))
    ended = sorted((x for x in videos if x[1]["status"] in ("published", "published_manually", "failed")),
                   key=lambda x: x[1].get("published_at", ""), reverse=True)
    try:
        site("bot_instagram", "POST", json={"paused": paused, "items": [
            {"key": k, "title": i.get("title") or i["name"], "status": i["status"], "attempts": i["attempts"],
             "new": i["status"] == "queued" and is_new(i), "link": i.get("permalink", "")} for k, i in queue + ended]})
    except (ApiError, requests.RequestException) as e:
        print("Could not update the Instagram queue on the Newton Reels page:", e)


def youtube_pass(state):
    """Uploads the oldest approved Newton Reel to YouTube (one a day); its Instagram copy follows in the same run."""
    t = now()
    # the evening run only retries: a reel approved during the day waits for the next morning
    until = t if MANUAL or t.hour < 12 else t.replace(hour=SLOTS[0][0], minute=SLOTS[0][1], second=0, microsecond=0)
    todo = sorted((i for i in state["videos"].values() if i.get("site_id") and i["status"] == "queued"
                   and not i.get("youtube_id") and parse_time(i["sort_key"]) <= until), key=lambda i: i["sort_key"])
    if not todo or DRY_RUN or posted_today(state, "youtube_at"):
        return
    item = todo[0]
    try:
        with tempfile.TemporaryDirectory() as tmp:
            path = os.path.join(tmp, item["site_id"] + ".mp4")
            site_download(item["site_id"], path)
            site_status(item, "publishing")
            vid, privacy = YouTube().upload(path, item["title"], item.get("description", ""))
    except (ApiError, BadVideo, requests.RequestException) as e:
        item["yt_attempts"] = item.get("yt_attempts", 0) + 1
        item["last_error"] = str(e)[:500]
        if item["yt_attempts"] >= MAX_ATTEMPTS:
            item["status"] = "failed"
            done(None, None, item, None, "failed", note=f"YouTube upload failed {MAX_ATTEMPTS} times: {str(e)[:300]}")
            notify(f"Gave up uploading '{item['title']}' to YouTube after {MAX_ATTEMPTS} tries.\n{e}", error=True)
        else:
            site_status(item, "approved")
            notify(f"YouTube upload of '{item['title']}' failed (try {item['yt_attempts']}/{MAX_ATTEMPTS}); "
                   f"will retry next slot.\n{e}", error=True)
        return
    item.update(youtube_id=vid, youtube_at=now().isoformat())
    save_state(state)  # at once, so a retry never uploads twice
    site_status(item, "published", note="On YouTube. Instagram is next.", youtube_url=f"https://youtube.com/shorts/{vid}")
    private = (f"\nYouTube kept it {privacy} (normal until the API audit is approved). Make it public: "
               f"https://studio.youtube.com/video/{vid}/edit") if privacy != "public" else ""
    notify(f"▶️ On YouTube: {item['title']}\nhttps://youtube.com/shorts/{vid}{private}")


def run(state, cfg):
    folders = cfg["drive_folders"]
    ig = Instagram(os.environ["IG_TOKEN"], cfg["instagram_user_id"], cfg["graph_version"])
    try:
        print("Instagram account:", ig.username())
    except ApiError as e:
        hint = ("The access token is invalid or expired. Generate a new System User token (SETUP.md step 3) "
                "and update the IG_TOKEN secret." if '"code":190' in str(e).replace(" ", "")
                else "Check the account is still Business/Creator and linked to the Facebook Page, and the token's permissions.")
        notify(f"Instagram health check failed. {hint}\n{e}", error=True)
        ig = None  # YouTube uploads still go out; Instagram waits until the account works again

    drive = Drive(os.environ["GDRIVE_SA_JSON"])
    inbox = drive.list(folders["inbox"])
    videos = youtube_uploads(os.environ["YT_API_KEY"], cfg["youtube_channel_id"])
    print(f"Drive Inbox: {len(inbox)} video file(s) {[f['name'] for f in inbox]}; YouTube: {len(videos)} public upload(s)")
    sync(state, cfg, drive, inbox, videos)
    if os.environ.get("REELS_TOKEN") and os.environ.get("YT_REFRESH_TOKEN"):  # approved Reels wait until YouTube is set up
        try:
            sync_site(state, cfg, site("bot_list"))
            state["instagram_first"] = site("bot_instagram")  # kept in state: the last known order if the page is down
        except (ApiError, requests.RequestException) as e:  # the site being down must not stop Drive videos
            print(f"::warning::Newton Reels page unreachable, approved Reels wait for the next run: {e}")
    save_state(state)

    inbox_ids = {f["id"] for f in inbox}
    ready = lambda: sorted(((fid, i) for fid, i in state["videos"].items() if i["status"] == "queued"
                            and (fid in inbox_ids or (i.get("site_id") and i.get("youtube_id")))),
                           key=ig_order(state))
    youtube_pass(state)
    ready = ready()  # a Newton Reel joins the Instagram queue once it is on YouTube
    print(f"{len(ready)} video(s) ready in queue")
    if not ready or not ig:
        return

    posts = ig.recent_posts()
    for fid, item in ready:
        key = norm(item["title"])
        post = next((m for m in posts if len(key) >= 8 and key in norm(m.get("caption"))), None)
        if post:
            item.update(status="published_manually", permalink=post.get("permalink", ""))
            done(drive, fid, item, folders, "published")
            print(f"Already on Instagram, skipping: {item['title']}")
    ready = [x for x in ready if x[1]["status"] == "queued"]
    # Asking Instagram also counts a reel the owner posted by hand, or one that went live despite an error.
    reel_today = any(m.get("media_product_type") == "REELS"
                     and parse_time(m["timestamp"]).astimezone(IST).date() == now().date() for m in posts)
    new = [x for x in ready if is_new(x[1])]
    leftovers = [x for x in ready if not is_new(x[1])]
    if DRY_RUN:
        ready = new + leftovers  # any video will do for the upload test
    elif new and not (posted_today(state, "published_at") or (reel_today and not MANUAL)):
        ready = new
    elif cfg.get("post_leftovers") and (MANUAL or now().hour >= 12):
        ready = leftovers
    else:
        print("Nothing more for Instagram in this run")
        return
    refused = 0
    with tempfile.TemporaryDirectory() as tmp:
        for fid, item in ready:
            try:
                if item.get("site_id"):
                    path = os.path.join(tmp, item["site_id"] + ".mp4")
                    site_download(item["site_id"], path)
                else:
                    path = os.path.join(tmp, fid + os.path.splitext(item["name"])[1])
                    drive.download(fid, path)
                path = ensure_compatible(path, force=item["attempts"] > 0)
            except BadVideo as e:
                item.update(status="failed", last_error=str(e))
                done(drive, fid, item, folders, "failed", note=f"Can't publish: {e}")
                notify(f"'{item['name']}' cannot be published: {e}. "
                       f"{'' if DRY_RUN else 'Moved to Failed; '}the next video will be used.", error=True)
                continue
            except (ApiError, requests.RequestException) as e:  # not the video's fault, so it costs no try
                notify(f"Could not download '{item['title']}' to post it on Instagram; will retry next slot.\n{e}", error=True)
                return

            container = None
            try:
                container = ig.upload(path, item["caption"])
                wait = 0 if DRY_RUN else slot_wait_seconds(now())
                if wait:
                    print(f"Ready. Waiting {wait:.0f}s for the slot...")
                    time.sleep(wait)
                if DRY_RUN:
                    notify(f"Would publish '{item['title']}' now. Upload test OK.\n\n{item['caption']}")
                    return
                media_id, link = ig.publish(container)
            except (ApiError, requests.RequestException) as e:
                item["attempts"] += 1
                item["last_error"] = str(e)[:500]
                if item["attempts"] >= MAX_ATTEMPTS:
                    item["status"] = "failed"
                    done(drive, fid, item, folders, "failed", note=f"Publishing failed {MAX_ATTEMPTS} times: {str(e)[:300]}")
                    notify(f"Gave up on '{item['title']}' after {MAX_ATTEMPTS} failed slots. Moved to Failed.\n{e}", error=True)
                else:
                    notify(f"Publishing '{item['title']}' failed (attempt {item['attempts']}/{MAX_ATTEMPTS}); "
                           f"will retry next slot.\n{e}", error=True)
                refused += 1
                # Past the upload it may be live despite the error, so a second video could double-post the slot.
                # Two refusals in one slot look like an Instagram outage: keep the other videos' tries.
                if container or refused == 2:
                    return
                continue

            item.update(status="published", ig_media_id=media_id, permalink=link, published_at=now().isoformat())
            done(drive, fid, item, folders, "published")
            notify(f"✅ Published on Instagram: {item['title']}\n{link}")
            return


def main():
    with open(os.path.join(ROOT, "config.json"), encoding="utf-8") as f:
        cfg = json.load(f)
    state = load_state()
    state.setdefault("started_at", now().isoformat())
    state.setdefault("videos", {})
    state.setdefault("reminded", [])
    try:
        run(state, cfg)
    except Exception as e:  # anything unexpected still gets reported
        notify(f"Unexpected error: {type(e).__name__}: {str(e)[:500]}", error=True)
        raise
    finally:
        save_state(state)
        push_instagram(state, paused=not cfg.get("post_leftovers"))
    sys.exit(1 if _notified_error else 0)  # non-zero makes GitHub email you too


if __name__ == "__main__":
    main()
