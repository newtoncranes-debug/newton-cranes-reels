import os
import shutil
import subprocess
import tempfile
import unittest
from datetime import datetime, timedelta

import publisher as p

CFG = {"hashtags": ["#NewtonCranes", "#EOTCrane"], "keyword_hashtags": {"hoist": "#ElectricHoist"}, "max_hashtags": 8,
       "drive_folders": {"inbox": "IN", "published": "PUB", "failed": "FAIL"}}


def vid(id, title, dur, published="2026-12-10T10:00:00Z"):
    return {"id": id, "title": title, "description": "", "published": published, "duration": dur}


class FakeDrive:
    def __init__(self):
        self.moves = []

    def move(self, fid, src, dst):
        self.moves.append((fid, dst))


class Helpers(unittest.TestCase):
    def test_parse_duration(self):
        self.assertEqual(p.parse_duration("PT1M5S"), 65)
        self.assertEqual(p.parse_duration("PT59S"), 59)
        self.assertEqual(p.parse_duration("PT1H"), 3600)
        self.assertEqual(p.parse_duration("P0D"), 0)

    def test_slot_wait(self):
        at = lambda h, m: datetime(2026, 12, 17, h, m, tzinfo=p.IST)
        self.assertEqual(p.slot_wait_seconds(at(5, 20)), 600)    # cron on time: wait for 05:30
        self.assertEqual(p.slot_wait_seconds(at(6, 20)), 0)      # cron late: publish now
        self.assertEqual(p.slot_wait_seconds(at(17, 25)), 300)
        self.assertEqual(p.slot_wait_seconds(at(12, 0)), 0)      # manual run: publish now
        self.assertEqual(p.slot_wait_seconds(at(23, 50)), 0)


class Caption(unittest.TestCase):
    def test_cleans_and_tags(self):
        desc = ("How an EOT crane hoist lifts 10 tonnes safely in our workshop. Full engineering breakdown.\n"
                "Subscribe for more!\nhttps://newtoncranes.example\n\n#shorts #crane")
        c = p.build_caption("Inside a 10T Hoist #shorts", desc, CFG)
        self.assertTrue(c.startswith("Inside a 10T Hoist\n\nHow an EOT crane"))
        self.assertNotIn("http", c)
        self.assertNotIn("Subscribe", c)
        self.assertNotIn("#shorts", c)
        self.assertTrue(c.endswith("#NewtonCranes #EOTCrane #ElectricHoist"))

    def test_long_description_is_cut_at_sentence(self):
        desc = "This is a sentence about crane girders. " * 20
        para = p.build_caption("T", desc, CFG).split("\n\n")[1]
        self.assertLessEqual(len(para), 300)
        self.assertTrue(para.endswith("."))

    def test_no_description(self):
        self.assertEqual(p.build_caption("Crane test", "", CFG), "Crane test\n\n#NewtonCranes #EOTCrane")


class Matching(unittest.TestCase):
    item = {"name": "clip.mp4", "duration": 45.2, "created": "2026-12-10T12:00:00Z"}

    def test_by_title(self):
        v, _ = p.match({**self.item, "name": "Inside a 10T Hoist.mp4"}, [vid("a", "Inside a 10T Hoist #shorts", 9)], set())
        self.assertEqual(v["id"], "a")

    def test_by_title_double_extension_and_emoji(self):
        videos = [vid("a", "What is an EOT Crane? | How It Works in 30 Seconds! 🏗️", 30),
                  vid("b", "What Are End Carriages in an EOT Crane? 🏗️ | Episode 11 #engineeringexplained", 30)]
        v, _ = p.match({**self.item, "name": "What is an EOT Crane How It Works in 30 Seconds.mp4.mp4"}, videos, set())
        self.assertEqual(v["id"], "a")
        v, _ = p.match({**self.item, "name": "What Are End Carriages in an EOT Crane Episode 11.mp4"}, videos, set())
        self.assertEqual(v["id"], "b")

    def test_partial_title(self):
        videos = [vid("a", "What Are End Carriages in an EOT Crane? | Episode 11", 30), vid("b", "Hoist basics", 30)]
        v, _ = p.match({**self.item, "name": "End Carriages in an EOT Crane.MP4"}, videos, set())
        self.assertEqual(v["id"], "a")

    def test_by_duration(self):
        v, _ = p.match(self.item, [vid("a", "x", 45), vid("b", "y", 30)], set())
        self.assertEqual(v["id"], "a")

    def test_used_video_not_matched_twice(self):
        v, why = p.match(self.item, [vid("a", "x", 45)], {"a"})
        self.assertIsNone(v)

    def test_same_length_uses_date(self):
        videos = [vid("old", "x", 45, "2025-01-01T00:00:00Z"), vid("new", "y", 45, "2026-12-10T08:00:00Z")]
        v, _ = p.match(self.item, videos, set())
        self.assertEqual(v["id"], "new")

    def test_ambiguous_is_held(self):
        videos = [vid("a", "x", 45), vid("b", "y", 45)]
        v, why = p.match(self.item, videos, set())
        self.assertIsNone(v)
        self.assertIn("rename", why)

    def test_drive_still_processing(self):
        v, why = p.match({**self.item, "duration": None}, [vid("a", "x", 45)], set())
        self.assertIsNone(v)


class Sync(unittest.TestCase):
    def setUp(self):
        p.notify = lambda *a, **k: None
        recent = (p.now() - timedelta(hours=1)).isoformat()
        self.state = {"started_at": "2026-01-01T00:00:00+00:00", "videos": {}, "reminded": []}
        self.files = [
            {"id": "f1", "name": "a.mp4", "createdTime": recent, "md5Checksum": "m1", "videoMediaMetadata": {"durationMillis": "45000"}},
            {"id": "f2", "name": "b.mp4", "createdTime": recent, "md5Checksum": "m2", "videoMediaMetadata": {"durationMillis": "30000"}},
            {"id": "f3", "name": "a copy.mp4", "createdTime": recent, "md5Checksum": "m1"},
            {"id": "f4", "name": "Nice Title.mp4", "createdTime": "2026-01-02T00:00:00Z", "md5Checksum": "m4",
             "videoMediaMetadata": {"durationMillis": "99000"}},
        ]
        self.videos = [vid("y1", "First", 45, "2026-12-01T00:00:00Z"), vid("y2", "Second", 30, "2026-11-01T00:00:00Z")]

    def test_queue_duplicates_and_fallback(self):
        drive = FakeDrive()
        p.sync(self.state, CFG, drive, self.files, self.videos)
        v = self.state["videos"]
        self.assertEqual((v["f1"]["status"], v["f1"]["youtube_id"]), ("queued", "y1"))
        self.assertEqual((v["f2"]["status"], v["f2"]["youtube_id"]), ("queued", "y2"))
        self.assertEqual(v["f3"]["status"], "duplicate")
        self.assertIn(("f3", "FAIL"), drive.moves)
        self.assertEqual(v["f4"]["status"], "queued")          # old, unmatched -> filename caption
        self.assertTrue(v["f4"]["caption"].startswith("Nice Title"))
        # re-running changes nothing and never queues a YouTube video twice
        p.sync(self.state, CFG, drive, self.files, self.videos)
        ids = [i.get("youtube_id") for i in v.values() if i.get("youtube_id")]
        self.assertEqual(len(ids), len(set(ids)))

    def test_recent_unmatched_waits(self):
        p.sync(self.state, CFG, FakeDrive(), self.files[:2], [])
        self.assertEqual(self.state["videos"]["f1"]["status"], "waiting")


class Spec(unittest.TestCase):
    def test_full_range_phone_video_is_accepted(self):
        probe = {"format": {"format_name": "mov,mp4,m4a,3gp,3g2,mj2", "duration": "30", "size": "20000000", "bit_rate": "8000000"},
                 "streams": [{"codec_type": "video", "codec_name": "h264", "pix_fmt": "yuvj420p", "avg_frame_rate": "30/1", "width": 1080},
                             {"codec_type": "audio", "codec_name": "aac", "sample_rate": "48000"}]}
        self.assertEqual(p.problems(probe), [])


@unittest.skipUnless(shutil.which("ffmpeg"), "ffmpeg not installed")
class VideoCheck(unittest.TestCase):
    def make(self, tmp, name, *args):
        path = os.path.join(tmp, name)
        subprocess.run(["ffmpeg", "-y", "-v", "error", "-f", "lavfi", "-i", "testsrc=size=360x640:rate=30",
                        "-f", "lavfi", "-i", "sine", "-t", "4", *args, path], check=True)
        return path

    def test_good_file_untouched_bad_file_fixed(self):
        with tempfile.TemporaryDirectory() as tmp:
            good = self.make(tmp, "good.mp4", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-c:a", "aac")
            self.assertEqual(p.ensure_compatible(good), good)
            forced = p.ensure_compatible(good, force=True)  # after Instagram refused it: a clean re-encode
            self.assertNotEqual(forced, good)
            self.assertEqual(p.problems(p.probe(forced)), [])
            ours = self.make(tmp, "ep.mp4", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-r", "60", "-c:a", "aac")
            thirty = p.ensure_compatible(ours)  # our 60 fps episodes go to Instagram at 30 fps
            self.assertAlmostEqual(p.fps_of(next(s for s in p.probe(thirty)["streams"] if s["codec_type"] == "video")), 30, 0)
            bad = self.make(tmp, "bad.mkv", "-c:v", "mpeg4", "-r", "15", "-c:a", "libopus")
            self.assertTrue(p.problems(p.probe(bad)))
            fixed = p.ensure_compatible(bad)
            self.assertEqual(p.problems(p.probe(fixed)), [])

    def test_corrupt_and_too_short(self):
        with tempfile.TemporaryDirectory() as tmp:
            junk = os.path.join(tmp, "junk.mp4")
            with open(junk, "wb") as f:
                f.write(b"not a video")
            self.assertRaises(p.BadVideo, p.probe, junk)
            short = os.path.join(tmp, "short.mp4")
            subprocess.run(["ffmpeg", "-y", "-v", "error", "-f", "lavfi", "-i", "testsrc", "-t", "1", short], check=True)
            self.assertRaises(p.BadVideo, p.problems, p.probe(short))


if __name__ == "__main__":
    unittest.main()


class RefusedUpload(unittest.TestCase):
    def slot(self, refuse=(), offline=False, publish_fails=False, posts=(), manual=False, first=(), hour=6,
             leftovers=None, dry=False, **b):
        """Runs one slot with videos A, B, C queued (b: extra fields of B). Returns (titles tried, state)."""
        from unittest import mock
        tried = []

        class IG:
            def __init__(self, *a): pass
            def username(self): return "x"
            def recent_posts(self): return posts

            def upload(self, path, caption):
                tried.append(caption)
                if caption in refuse:
                    raise p.ApiError("ProcessingFailedError")
                return "container"

            def publish(self, container):
                if publish_fails:
                    raise p.ApiError("timeout")
                return "media", "link"

        class Drive(FakeDrive):
            def __init__(self, *a): super().__init__()
            def list(self, folder): return [{"id": c, "name": c + ".mp4"} for c in "ABC"]

            def download(self, fid, path):
                if offline:
                    raise p.requests.ConnectionError("Network is unreachable")

        t = p.now().replace(hour=hour)
        state = {"videos": {c: {"name": c + ".mp4", "title": c, "caption": c, "status": "queued", "attempts": 0,
                                "sort_key": c, "site_id": c, "youtube_id": c,
                                "youtube_at": t.isoformat()} for c in "ABC"}}
        if leftovers is not None:  # C went to YouTube today, A and B long ago
            state["videos"]["A"].pop("youtube_at"), state["videos"]["B"].pop("youtube_at")
        state["videos"]["B"].update(b)
        state["instagram_first"] = list(first)
        cfg = dict(CFG, instagram_user_id="1", graph_version="v", youtube_channel_id="c", post_leftovers=leftovers)
        env = {"IG_TOKEN": "t", "GDRIVE_SA_JSON": "{}", "YT_API_KEY": "k", "REELS_TOKEN": ""}
        with mock.patch.multiple(p, Instagram=IG, Drive=Drive, DRY_RUN=dry, MANUAL=manual, now=lambda: t, site_status=lambda *a, **k: None,
                                 site_download=lambda *a: Drive().download(*a), youtube_uploads=lambda *a: [],
                                 sync=lambda *a: None, save_state=lambda s: None, youtube_pass=lambda *a: None,
                                 ensure_compatible=lambda path, force=False: path, slot_wait_seconds=lambda t: 0,
                                 notify=lambda *a, **k: None), mock.patch.dict(os.environ, env):
            p.run(state, cfg)
        return tried, state["videos"]

    def test_next_video_takes_the_slot(self):
        tried, v = self.slot(refuse="A")
        self.assertEqual(tried, ["A", "B"])
        self.assertEqual((v["A"]["status"], v["A"]["attempts"], v["B"]["status"]), ("queued", 1, "published"))

    def test_reels_put_first_on_the_page_go_first(self):
        self.assertEqual(self.slot(refuse="ABC", first="CB")[0], ["C", "B"])
        self.assertEqual(self.slot(first=["gone"])[0], ["A"])  # a reel that no longer waits changes nothing

    def test_new_reel_goes_out_with_youtube_and_leftovers_wait_for_the_evening(self):
        self.assertEqual(self.slot(leftovers=False)[0], ["C"])                    # morning: today's reel, not the older A
        self.assertEqual(self.slot(leftovers=False, refuse="C")[0], ["C"])        # refused: no leftover instead
        self.assertEqual(self.slot(leftovers=False, hour=18)[0], ["C"])           # evening: tries today's reel again
        self.assertEqual(self.slot(leftovers=True)[0], ["C"])
        up = [self.reel("today's, by hand or by us", p.now())]
        self.assertEqual(self.slot(leftovers=False, hour=18, posts=up)[0], [])    # paused
        self.assertEqual(self.slot(leftovers=True, hour=18, posts=up)[0], ["A"])  # switched on
        self.assertEqual(self.slot(leftovers=True, hour=6, posts=up)[0], [])
        self.assertEqual(self.slot(leftovers=False, manual=True, posts=up, refuse="C")[0], ["C"])

    def test_failed_download_costs_no_try(self):
        tried, v = self.slot(offline=True)
        self.assertEqual((tried, v["A"]["attempts"], v["A"]["status"]), ([], 0, "queued"))

    def test_outage_stops_after_two(self):
        tried, v = self.slot(refuse="ABC")
        self.assertEqual((tried, v["C"]["attempts"]), (["A", "B"], 0))

    def test_error_after_upload_does_not_post_another(self):
        self.assertEqual(self.slot(publish_fails=True)[0], ["A"])

    def test_one_video_a_day(self):
        today, yesterday = p.now().isoformat(), (p.now() - timedelta(days=1)).isoformat()
        posted = {"status": "published", "published_at": today}
        self.assertEqual(self.slot(**posted)[0], [])
        self.assertEqual(self.slot(manual=True, **posted)[0], ["A"])  # the "Run workflow" button still posts
        self.assertEqual(self.slot(status="published", published_at=yesterday)[0], ["A"])

    def reel(self, caption, when, kind="REELS"):
        return {"caption": caption, "media_product_type": kind, "permalink": "L",
                "timestamp": when.astimezone(p.timezone.utc).strftime("%Y-%m-%dT%H:%M:%S+0000")}  # Instagram's format

    def test_reel_posted_by_hand_is_todays_video(self):
        posts = [self.reel("Crane wheels! #tags", p.now())]
        tried, v = self.slot(posts=posts, title="Crane wheels")
        self.assertEqual((tried, v["B"]["status"], v["B"]["permalink"]), ([], "published_manually", "L"))
        self.assertEqual(self.slot(posts=[self.reel("not from the queue", p.now())])[0], [])
        self.assertEqual(self.slot(posts=posts, manual=True, title="Crane wheels")[0], ["A"])

    def test_older_reels_and_todays_photos_leave_the_slot_open(self):
        day_before = p.now().replace(hour=0, minute=0, second=0) - timedelta(minutes=5)  # 23:55 IST yesterday
        self.assertEqual(self.slot(posts=[self.reel("x", day_before), self.reel("y", p.now(), "FEED")])[0], ["A"])


class YouTubeDaily(unittest.TestCase):
    def test_evening_only_uploads_if_the_morning_did_not(self):
        from unittest import mock
        uploaded, fail = [], [True]

        class YT:
            def upload(self, path, title, description):
                if fail.pop() if fail else False:
                    raise p.ApiError("down")
                uploaded.append(title)
                return "id" + title, "public"

        state = {"videos": {c: {"title": c, "site_id": c, "status": "queued",
                                "sort_key": f"2026-12-2{n}T10:00:00+00:00"} for n, c in enumerate("AB")}}
        clock = [p.now().replace(hour=6)]
        with mock.patch.multiple(p, YouTube=YT, DRY_RUN=False, MANUAL=False, site_download=lambda *a: None,
                                 site_status=lambda *a, **k: None, save_state=lambda s: None, notify=lambda *a, **k: None,
                                 now=lambda: clock[0]):
            p.youtube_pass(state)  # morning fails
            clock[0] = clock[0].replace(hour=18)
            p.youtube_pass(state)  # evening retries the same video
            p.youtube_pass(state)  # nothing more today
            self.assertEqual(uploaded, ["A"])
            state["videos"]["A"]["youtube_at"] = (clock[0] - timedelta(days=1)).isoformat()
            state["videos"]["B"]["sort_key"] = clock[0].replace(hour=9).isoformat()
            p.youtube_pass(state)  # approved during the day: not this evening
            self.assertEqual(uploaded, ["A"])
            clock[0] = (clock[0] + timedelta(days=1)).replace(hour=6)
            p.youtube_pass(state)  # next morning
        self.assertEqual(uploaded, ["A", "B"])


class BackupUpload(unittest.TestCase):
    def send(self, link_works=True, dry=False):
        """Uploads while Meta's upload host refuses everything. Returns the calls made."""
        from unittest import mock
        calls = []

        def http(method, url, **kw):
            if url.endswith("/media"):
                calls.append(kw["data"].get("video_url") or "direct")
                return {"id": "C", "uri": "https://rupload/x"}
            if "rupload" in url:
                raise p.ApiError("ProcessingFailedError")
            return {"status_code": "FINISHED" if link_works else "ERROR"}

        def site(action, method="GET", **kw):
            calls.append(action)
            return {"name": "abc"}

        with tempfile.TemporaryDirectory() as tmp:
            path = os.path.join(tmp, "v.mp4")
            with open(path, "wb") as f:
                f.write(b"x")
            with mock.patch.multiple(p, http=http, site=site, DRY_RUN=dry), mock.patch.object(p.time, "sleep"):
                try:
                    calls.append(p.Instagram("t", "1", "v").upload(path, "cap"))
                except p.ApiError:
                    calls.append("failed")
        return calls

    LINK = ["bot_link", "https://vishalviswan.pro/newton-reels/links/abc.mp4", "bot_unlink"]

    def test_link_takes_over_and_is_deleted(self):
        self.assertEqual(self.send(), ["direct", *self.LINK, "C"])
        self.assertEqual(self.send(dry=True), [*self.LINK, "C"])

    def test_link_is_deleted_when_it_fails_too(self):
        self.assertEqual(self.send(link_works=False), ["direct", *self.LINK, "direct", "failed"])


class NewtonReels(unittest.TestCase):
    def entry(self, status, id="e1"):
        return {"id": id, "status": status, "topic": "How a Wire Rope Hoist Works", "updated": "2026-12-17T12:00:00Z",
                "description": "The drum winds the wire rope to lift the hook block."}

    def test_only_approved_entries_join_the_queue(self):
        state = {"videos": {}}
        p.sync_site(state, CFG, [self.entry("approved"), self.entry("ready", "e2"), self.entry("published", "e3")])
        self.assertEqual(list(state["videos"]), ["site:e1"])
        item = state["videos"]["site:e1"]
        self.assertEqual((item["status"], item["site_id"]), ("queued", "e1"))
        self.assertIn("#ElectricHoist", item["caption"])

    def test_queued_item_is_not_reset_but_failed_one_starts_over(self):
        state = {"videos": {"site:e1": {"status": "queued", "youtube_id": "Y"}, "site:e2": {"status": "failed", "youtube_id": "Z"}}}
        p.sync_site(state, CFG, [self.entry("approved"), self.entry("approved", "e2")])
        self.assertEqual(state["videos"]["site:e1"]["youtube_id"], "Y")
        self.assertNotIn("youtube_id", state["videos"]["site:e2"])

    def test_an_approval_taken_back_leaves_the_queue_unless_already_on_youtube(self):
        state = {"videos": {"site:e1": {"status": "queued"}, "site:e2": {"status": "queued", "youtube_id": "Y"}}}
        p.sync_site(state, CFG, [self.entry("ready"), self.entry("ready", "e2")])
        self.assertEqual(list(state["videos"]), ["site:e2"])

    def test_done_moves_drive_files_but_not_site_items(self):
        drive, calls = FakeDrive(), []
        old, p.site_status = p.site_status, lambda item, s, **kw: calls.append((s, kw["youtube_url"]))
        try:
            p.done(drive, "f1", {}, CFG["drive_folders"], "published")
            p.done(drive, "site:e1", {"site_id": "e1", "youtube_id": "Y"}, CFG["drive_folders"], "published")
        finally:
            p.site_status = old
        self.assertEqual(len(drive.moves), 1)
        self.assertEqual(calls, [("published", "https://youtube.com/shorts/Y")])

    def test_instagram_failure_keeps_a_youtube_live_entry_published(self):
        calls = []
        old, p.site_status = p.site_status, lambda item, s, **kw: calls.append((s, kw["note"]))
        try:
            p.done(None, "site:e1", {"site_id": "e1", "youtube_id": "Y"}, None, "failed", note="token expired")
        finally:
            p.site_status = old
        self.assertEqual(calls, [("published", "On YouTube. Instagram: token expired")])
