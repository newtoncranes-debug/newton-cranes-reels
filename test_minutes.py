import unittest
from datetime import datetime, timezone

import minutes as m

NOW = datetime(2027, 1, 10, 12, tzinfo=timezone.utc)


def r(start, end, name="Build Newton Reel", status="completed"):
    return {"name": name, "status": status, "run_started_at": start, "updated_at": end}


class Minutes(unittest.TestCase):
    def test_every_run_rounds_up_and_only_private_time_counts(self):
        runs = [r("2027-01-02T00:00:00Z", "2027-01-02T00:50:00Z"),    # still public: free
                r("2027-01-05T00:00:00Z", "2027-01-05T00:00:20Z"),    # a check: 1 minute
                r("2027-01-06T00:00:00Z", "2027-01-06T00:30:10Z"),    # a reel: 31
                r("2027-01-10T11:58:00Z", "2027-01-10T11:58:01Z", "Publish Reel", "in_progress")]  # running: 2 so far
        d = m.report(True, runs, {"since": "2027-01-04T00:00:00+00:00"}, NOW)
        self.assertEqual((d["used"], d["left"], d["builds"]), (34, 1966, 1966 // 34))

    def test_starts_from_the_last_public_report_and_resets_each_month(self):
        self.assertEqual(m.report(True, [], {"private": False, "since": "", "updated": "2027-01-04T05:00:00+00:00"}, NOW)["since"], "2027-01-04T05:00:00+00:00")
        self.assertEqual(m.report(True, [], {"since": "2026-12-20T00:00:00+00:00"}, NOW)["since"], "2027-01-01T00:00:00+00:00")

    def test_public_is_free(self):
        self.assertEqual(m.report(False, [], {}, NOW)["private"], False)

    def test_a_render_on_github_counts_every_machine(self):
        big = r("2027-01-06T00:00:00Z", "2027-01-06T01:10:00Z")
        jobs = [{"conclusion": "success", "started_at": "2027-01-06T00:10:00Z", "completed_at": "2027-01-06T01:00:00Z"}] * 16 + [{"conclusion": "skipped", "started_at": "2027-01-06T00:10:00Z", "completed_at": "2027-01-06T00:10:00Z"}]
        used, one = m.count([big], NOW.replace(day=1), NOW, lambda _: jobs)
        self.assertEqual((used, one), (800, m.BUILD))
