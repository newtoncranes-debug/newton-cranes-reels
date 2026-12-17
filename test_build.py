import unittest
from datetime import datetime, timedelta, timezone

import build as b

NOW = datetime(2026, 12, 17, 12, tzinfo=timezone.utc)


def e(status, hours_ago=0, id="x"):
    return {"id": id, "status": status, "updated": (NOW - timedelta(hours=hours_ago)).isoformat()}


class Pick(unittest.TestCase):
    def test_first_queued(self):
        self.assertEqual(b.pick([e("published"), e("queued", id="a"), e("queued", id="b")], NOW)["id"], "a")

    def test_waits_while_one_is_in_the_pipeline(self):
        for s in ("ready", "approved", "publishing", "building"):
            self.assertIsNone(b.pick([e(s), e("queued")], NOW), s)

    def test_retries_stale_build(self):
        self.assertEqual(b.pick([e("queued", id="q"), e("building", 4, id="s")], NOW)["id"], "s")

    def test_slug(self):
        self.assertEqual(b.slug("What Is a Wire Rope Hoist?"), "what-is-a-wire-rope-hoist")


class Piece(unittest.TestCase):
    def test_pieces_join_on_whole_frames(self):
        import json, os, re, tempfile
        d = tempfile.mkdtemp()
        with open(os.path.join(d, "events.json"), "w") as f:
            json.dump({"dur": 39.5}, f)
        prev = 0
        for i in range(16):
            start, end = map(float, re.findall(r"[\d.]+", b.piece(d, 16, i)))
            self.assertEqual(round(start * 60), prev)  # starts where the last piece ended
            prev = round(end * 60)
        self.assertEqual(prev, 2370)

