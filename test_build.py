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

    def test_keeps_four_in_stock(self):
        q = e("queued", id="next")
        for s in ("ready", "approved", "publishing"):
            self.assertIsNotNone(b.pick([e(s)] * 3 + [q], NOW), s)
            self.assertIsNone(b.pick([e(s)] * 4 + [q], NOW), s)
        waits = [e("building", id="w1"), e("building", id="w2")]
        self.assertIsNotNone(b.pick(waits + [e("ready"), q], NOW, {"w1", "w2"}))  # those on their way count too
        self.assertIsNone(b.pick(waits + [e("ready")] * 2 + [q], NOW, {"w1", "w2"}))
        self.assertIsNone(b.pick([e("building"), q], NOW))  # one that is not handed over is still being prepared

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


class HandOver(unittest.TestCase):
    MORNING = datetime(2027, 1, 20, 0, 30, tzinfo=timezone.utc)  # 06:00 IST

    def test_a_reel_waiting_for_the_office_pc_is_not_marked_failed(self):
        from unittest import mock
        queue = [dict(e("building", id="waits"), topic="w"), dict(e("building", id="died"), topic="d")]
        with mock.patch.object(b, "site", side_effect=lambda a, *k, **kw: queue if a == "bot_list" else {}), \
                mock.patch.object(b, "handed_over", return_value={"waits": ("ep60-w", 1)}), mock.patch.object(b, "fail") as fail:
            b.prepare()
        self.assertEqual([c.args[0]["id"] for c in fail.call_args_list], ["died"])

    def test_github_renders_only_when_the_stock_is_empty(self):
        q, handed = [e("building", id="w")], {"w": ("ep60-w", 23)}
        self.assertEqual(b.takeover(q, handed, None, self.MORNING)["id"], "w")
        self.assertIsNone(b.takeover(q + [e("ready")], handed, None, self.MORNING))       # one is left to approve
        self.assertIsNone(b.takeover(q, {"w": ("ep60-w", 5)}, None, self.MORNING))         # the PC had no daytime yet
        self.assertIsNone(b.takeover(q, handed, None, self.MORNING.replace(hour=9)))
        self.assertIsNone(b.takeover(q, handed, 1400, self.MORNING))                       # 11 days at 50 a day must stay covered
        self.assertIsNotNone(b.takeover(q, handed, 1600, self.MORNING))

    def test_a_new_folder_skips_numbers_that_wait_for_the_pc(self):
        from unittest import mock
        queue = [dict(e("building", id="w"), topic="w"), dict(e("queued", id="n"), topic="n")]
        with mock.patch.object(b, "site", side_effect=lambda a, *k, **kw: queue if a == "bot_list" else {}), mock.patch.object(b, "set_status"), \
                mock.patch.object(b, "handed_over", return_value={"w": ("ep60-w", 1)}), mock.patch.object(b, "build", return_value=(0, "ep61-n")) as build:
            b.prepare()
        self.assertEqual(build.call_args.args[1], [60])

    def pc(self, pressed_ago=None, idle=False, ids=(), now=False, online=True, unsent=False):
        """What the PC does: the entries it renders, whether it asks GitHub to prepare one, whether it uses the network."""
        import time
        from unittest import mock
        import render_pc as r
        with mock.patch.multiple(r, page=mock.Mock(return_value=int(time.time() - pressed_ago) if pressed_ago is not None else 0), idle=mock.Mock(return_value=idle),
                                 git=mock.DEFAULT, waiting=mock.Mock(return_value=list(ids)), one=mock.DEFAULT, prepare_one=mock.DEFAULT, say=mock.DEFAULT, send=mock.DEFAULT,
                                 fetch=mock.Mock(return_value=online), fresh=mock.Mock(return_value=True), made=mock.Mock(return_value={"x": not unsent})) as m, \
                mock.patch.object(r.os, "name", "test"):
            r.main(now)
            return [c.args[0] for c in m["one"].call_args_list], m["prepare_one"].called, r.fetch.called

    def test_the_pc_leaves_a_user_alone(self):
        self.assertEqual(self.pc(ids="a"), ([], False, False))                          # in use: not even the network
        self.assertEqual(self.pc(ids="a", unsent=True), ([], False, True))              # a film made offline is still sent
        self.assertEqual(self.pc(idle=True, ids="ab"), (["a", "b"], False, True))
        self.assertEqual(self.pc(60, idle=True), ([], True, True))                      # "Render now" on the page: GitHub is asked
        self.assertEqual(self.pc(4 * 3600, idle=True), ([], False, True))               # an old press no longer counts

    def test_the_desktop_icon_starts_at_once_also_offline(self):
        self.assertEqual(self.pc(now=True, ids="ab"), (["a", "b"], False, True))
        self.assertEqual(self.pc(now=True, ids="a", online=False), (["a"], False, True))
        self.assertEqual(self.pc(now=True), ([], True, True))
        self.assertEqual(self.pc(now=True, online=False), ([], False, True))

    def test_a_crashed_piece_is_rendered_again(self):
        import json, os, tempfile
        from unittest import mock
        import render_pc
        d = tempfile.mkdtemp()
        with open(os.path.join(d, "events.json"), "w") as f:
            json.dump({"dur": 4}, f)
        film = os.path.join(d, "final.mp4")
        open(film, "w").close()
        calls = []

        def run(cmd, cwd, **kw):
            calls.append(cmd)
            if len(calls) == 2:  # the first piece, first try
                raise RuntimeError("Target crashed")
        with mock.patch.object(b, "run", run), mock.patch.object(b, "assemble", return_value=film), mock.patch.object(render_pc.time, "sleep"), mock.patch.object(render_pc, "say"):
            self.assertEqual(render_pc.render(d), film)
        self.assertEqual(len(calls), 1 + 4 + 1)  # npm, four pieces, one of them twice
