import unittest
from datetime import datetime, timedelta, timezone

import build as b

NOW = datetime(2026, 12, 17, 12, tzinfo=timezone.utc)


def e(status, hours_ago=0, id="x"):
    return {"id": id, "status": status, "updated": (NOW - timedelta(hours=hours_ago)).isoformat()}


class Pick(unittest.TestCase):
    def test_first_queued(self):
        self.assertEqual(b.pick([e("published"), e("queued", id="a"), e("queued", id="b")], NOW)["id"], "a")

    def test_the_list_order_decides_not_the_age(self):
        q = [dict(e("queued", id="moved-up"), created="2026-12-20 04:47"), dict(e("queued", id="older"), created="2026-12-20 04:45")]
        self.assertEqual(b.pick(q, NOW)["id"], "moved-up")

    def test_planned_entries_wait_for_their_script(self):
        self.assertEqual(b.pick([e("planned"), e("queued", id="b")], NOW)["id"], "b")

    def test_builds_until_two_are_waiting(self):
        for s in ("ready", "approved", "publishing"):
            self.assertIsNotNone(b.pick([e(s), e("queued")], NOW), s)
            self.assertIsNone(b.pick([e(s), e("ready"), e("queued")], NOW), s)
        self.assertIsNone(b.pick([e("building"), e("queued")], NOW))

    def test_episode_label_comes_from_the_title_or_script(self):
        self.assertEqual(b.episode_label({"topic": "Jib Crane | Episode 23", "script": "Welcome to Episode 23."}), 23)
        self.assertEqual(b.episode_label({"topic": "Hook Block", "script": "Hi.\nWelcome to episode 15 of our series"}), 15)
        self.assertEqual(b.episode_label({"topic": "Unload 10 Tonnes From a Train?", "script": "x", "episode": 24}), 0)

    def test_slug(self):
        self.assertEqual(b.slug("What Is a Wire Rope Hoist?"), "what-is-a-wire-rope-hoist")


class Style(unittest.TestCase):
    def test_every_build_starts_from_the_approved_style(self):
        import os, tempfile
        from unittest import mock
        root, style = tempfile.mkdtemp(), os.path.join(b.EPS, b.STYLE)
        self.assertTrue(os.path.exists(os.path.join(style, "src", "main.js")))
        with open(os.path.join(b.EPS, "PROMPT.md"), encoding="utf-8") as f:
            prompt = f.read()
        b.shutil.copytree(style, os.path.join(root, b.STYLE), ignore=b.shutil.ignore_patterns("node_modules", "out", "stills", "audio"))
        os.makedirs(os.path.join(root, "ep99-newest-old-style", "src"))
        with open(os.path.join(root, "PROMPT.md"), "w", encoding="utf-8") as f:
            f.write(prompt)
        seen = {}

        def claude(cmd, cwd, **kw):  # stands in for Claude writing the scene
            seen["prompt"] = cmd[2]
            with open(os.path.join(cwd, "src", "main.js"), encoding="utf-8") as f:
                seen["scene"] = f.read()
            with open(os.path.join(cwd, "src", "main.js"), "a", encoding="utf-8") as f:
                f.write("// new")
            return mock.Mock(returncode=0, stdout="", stderr="")
        item = {"id": "e1", "topic": "Jib Crane | Episode 30", "script": "Hi.\nBye.", "description": "d"}
        with mock.patch.object(b, "EPS", root), mock.patch.object(b, "run"), mock.patch.object(b.subprocess, "run", claude):
            label, folder = b.build(item)
        with open(os.path.join(style, "src", "main.js"), encoding="utf-8") as f:
            self.assertEqual(seen["scene"], f.read())
        self.assertEqual((label, os.path.basename(folder)), (30, "ep100-jib-crane-episode-30"))
        self.assertIn("Episode 30: <topic", seen["prompt"])

    def test_a_rejected_short_keeps_its_scene_unless_the_script_changed(self):
        import json, os, tempfile
        from unittest import mock
        root, style = tempfile.mkdtemp(), os.path.join(b.EPS, b.STYLE)
        skip = b.shutil.ignore_patterns("node_modules", "out", "stills", "audio")
        b.shutil.copytree(style, os.path.join(root, b.STYLE), ignore=skip)
        b.shutil.copy(os.path.join(b.EPS, "PROMPT.md"), root)
        item = {"id": "e1", "topic": "Jib Crane", "script": "Hi there.\nBye.", "description": "d", "note": "logo left"}

        def build(script, old_look=False):
            mine = os.path.join(root, "ep99-jib-crane")
            b.shutil.rmtree(mine, ignore_errors=True)
            b.shutil.copytree(style, mine, ignore=skip)
            with open(os.path.join(mine, ".entry"), "w") as f:
                f.write("e1")
            with open(os.path.join(mine, "tools", "words.json"), "w") as f:
                json.dump([[["Hi", 0, 1], ["there.", 1, 2]], [["Bye.", 2, 3]]], f)
            with open(os.path.join(mine, "src", "main.js"), "w") as f:
                f.write("// mine" + ("" if old_look else "\nconst CAP = 1;"))
            seen = {}

            def claude(cmd, cwd, **kw):  # changes only the README, as when the fix is already in the scene
                with open(os.path.join(cwd, "src", "main.js"), encoding="utf-8") as f:
                    seen["kept"] = f.read().startswith("// mine")
                seen["fix"] = "wants corrections, not a new film" in cmd[2]
                with open(os.path.join(cwd, "README.md"), "a") as f:
                    f.write("checked")
                return mock.Mock(returncode=0, stdout="", stderr="")
            with mock.patch.object(b, "EPS", root), mock.patch.object(b, "run"), mock.patch.object(b.subprocess, "run", claude):
                try:
                    b.build(dict(item, script=script))
                except RuntimeError:
                    seen["failed"] = True  # a new film with an unchanged scene still counts as "Claude did not write"
            return seen
        self.assertEqual(build("Hi there.\nBye."), {"kept": True, "fix": True})
        self.assertEqual(build("Hello.\nBye."), {"kept": False, "fix": False, "failed": True})
        self.assertEqual(build("Hi there.\nBye.", old_look=True), {"kept": False, "fix": False, "failed": True})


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



class Prune(unittest.TestCase):
    def test_removes_older_copies_only(self):
        import os, tempfile
        root = tempfile.mkdtemp()
        def mk(name, entry=None):
            os.makedirs(os.path.join(root, name))
            if entry:
                with open(os.path.join(root, name, ".entry"), "w") as f:
                    f.write(entry)
        mk("ep12-long-cross-travel"); mk("ep13-wire-rope"); mk("ep14-wire-rope"); mk("ep15-wire-rope", "e1"); mk("ep16-gearbox", "e2")
        old, b.EPS = b.EPS, root
        try:
            b.prune(os.path.join(root, "ep15-wire-rope"))
        finally:
            b.EPS = old
        self.assertEqual(sorted(os.listdir(root)), ["ep12-long-cross-travel", "ep15-wire-rope", "ep16-gearbox"])
