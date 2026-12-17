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
