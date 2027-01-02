import json
import unittest
from unittest import mock

import write as w

GOOD = {"topic": "T", "description": "d", "script": "a\nb\nc\nd\ne\nNewton Crane Industries – Engineering the Movement.", "steps": "1. s"}


class Writer(unittest.TestCase):
    def run_main(self, queue, answer=lambda prompt, name: json.dumps(GOOD) if name == "short.json" else "One?\n★ Two?"):
        calls = []

        def site(action, method="GET", **kw):
            if action == "bot_list":
                return queue
            calls.append((action, kw["json"]))
        with mock.patch.object(w, "site", site), mock.patch.object(w, "claude", answer), mock.patch.object(w, "notify"):
            w.main()
        return calls

    def entry(self, id, status="planned", topic="How?", **kw):
        return {"id": id, "status": status, "topic": topic, "script": "", "note": "", **kw}

    def test_writes_only_the_first_three_and_numbers_all_but_starred(self):
        seen = []

        def answer(prompt, name):
            seen.append("Welcome to Episode 30" in prompt)
            return json.dumps(GOOD)
        q = [self.entry("a", topic="★ Wind?"), self.entry("b"), self.entry("c", "queued")] + [self.entry(i) for i in "defg"]
        self.assertEqual([(a, j["id"]) for a, j in self.run_main(q, answer)], [("bot_write", "a"), ("bot_write", "b")])
        self.assertEqual(seen, [False, True])

    def test_a_bad_answer_is_noted_and_not_retried(self):
        calls = self.run_main([self.entry(i) for i in "abcdef"][:1] + [self.entry(i, "queued") for i in "bcdef"], lambda p, n: "{}")
        self.assertEqual(calls[0][0], "bot_status")
        self.assertTrue(calls[0][1]["note"].startswith(w.FAILED))
        self.assertEqual(self.run_main([self.entry("a", note=w.FAILED + ": x")] + [self.entry(i, "queued") for i in "bcdef"]), [])

    def test_a_short_list_is_refilled_but_an_empty_one_is_left(self):
        self.assertEqual(self.run_main([self.entry("a", "queued")]), [("bot_plan", {"topics": "One?\n★ Two?"})])
        self.assertEqual(self.run_main([self.entry("a", "published")]), [])


if __name__ == "__main__":
    unittest.main()
