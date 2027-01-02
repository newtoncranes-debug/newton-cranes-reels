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
            seen["prompt"] = kw["input"]
            with open(os.path.join(cwd, "src", "main.js"), encoding="utf-8") as f:
                seen["scene"] = f.read()
            with open(os.path.join(cwd, "src", "main.js"), "a", encoding="utf-8") as f:
                f.write("// new")
            return mock.Mock(returncode=0, stdout="", stderr="")
        item = {"id": "e1", "topic": "Jib Crane | Episode 30", "script": "Hi.\nBye.", "description": "d"}
        with mock.patch.object(b, "EPS", root), mock.patch.object(b, "run"), mock.patch.object(b, "layout", return_value=[]), mock.patch.object(b.subprocess, "run", claude):
            label, folder = b.build(item)
        with open(os.path.join(style, "src", "main.js"), encoding="utf-8") as f:
            self.assertEqual(seen["scene"], f.read())
        self.assertEqual((label, os.path.basename(folder)), (30, "ep100-jib-crane-episode-30"))
        self.assertIn("Episode 30: <topic", seen["prompt"])

    def test_layout_problems_are_corrected_and_the_rest_is_shown_to_the_client(self):
        import os, tempfile
        from unittest import mock
        root, bad = tempfile.mkdtemp(), '1.00-2.00 s: "W" is cut off or too close to the edge'
        b.shutil.copytree(os.path.join(b.EPS, b.STYLE), os.path.join(root, b.STYLE), ignore=b.shutil.ignore_patterns("node_modules", "out", "stills", "audio"))
        b.shutil.copy(os.path.join(b.EPS, "PROMPT.md"), root)
        asked = []

        def claude(cmd, cwd, **kw):
            asked.append(kw["input"])
            with open(os.path.join(cwd, "src", "main.js"), "a", encoding="utf-8") as f:
                f.write("// new")
            return mock.Mock(returncode=0, stdout="", stderr="")
        item = {"id": "e1", "topic": "Jib Crane", "script": "Hi.\nBye.", "description": "d"}
        for answers, rounds, left in (([[bad], []], 2, ""), ([[bad]] * 3, 3, bad)):
            asked.clear()
            with mock.patch.object(b, "EPS", root), mock.patch.object(b, "run"), mock.patch.object(b, "layout", side_effect=answers), mock.patch.object(b.subprocess, "run", claude):
                _, folder = b.build(item)
            self.assertEqual(len(asked), rounds)
            self.assertIn(bad, asked[1])
            os.makedirs(os.path.join(folder, "out"), exist_ok=True)
            final = os.path.join(folder, "out", "final.mp4")
            open(final, "w").close()
            with mock.patch.object(b.requests, "post", return_value=mock.Mock(ok=True)), mock.patch.dict(os.environ, REELS_TOKEN="x"), \
                    mock.patch.object(b, "set_status") as status, mock.patch.object(b, "notify"):
                b.finish(item, final)
            self.assertEqual(status.call_args.kwargs["note"].endswith(left) and bool(status.call_args.kwargs["note"]), bool(left))

    def test_the_layout_check_reads_its_list(self):
        from unittest import mock
        line = '1.00-2.00 s: "W" is cut off or too close to the edge'
        for code, out, want in ((0, "layout ok", []), (1, line + "\n1 layout problems", [line])):
            with mock.patch.object(b.subprocess, "run", return_value=mock.Mock(returncode=code, stdout=out, stderr="")):
                self.assertEqual(b.layout("."), want)
        with mock.patch.object(b.subprocess, "run", return_value=mock.Mock(returncode=1, stdout="", stderr="PAGE ERROR")):
            self.assertRaises(RuntimeError, b.layout, ".")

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
                seen["fix"] = "wants corrections, not a new film" in kw["input"]
                with open(os.path.join(cwd, "README.md"), "a") as f:
                    f.write("checked")
                return mock.Mock(returncode=0, stdout="", stderr="")
            with mock.patch.object(b, "EPS", root), mock.patch.object(b, "run"), mock.patch.object(b, "layout", return_value=[]), mock.patch.object(b.subprocess, "run", claude):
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
    DAY = datetime(2027, 1, 20, 0, 35, tzinfo=timezone.utc)

    def test_a_stopped_run_is_cleaned_up(self):
        from unittest import mock
        old, new = (self.DAY - timedelta(hours=5)).isoformat(), (self.DAY - timedelta(hours=1)).isoformat()

        def q():
            return [{"id": "waits", "status": "building", "updated": old}, {"id": "pc", "status": "building", "updated": new, "note": b.PC_NOTE},
                    {"id": "gh", "status": "building", "updated": old, "note": "GitHub"}, {"id": "gh-busy", "status": "building", "updated": new, "note": "GitHub"}]
        for pc, back in ((True, ["pc"]), (False, [])):
            with mock.patch.object(b, "PC", pc), mock.patch.object(b, "set_status") as st, mock.patch.object(b, "fail") as fail:
                b.tidy(q(), {"waits": ("ep60-w", 1)}, self.DAY)
            self.assertEqual([c.args[0]["id"] for c in st.call_args_list], back)  # on GitHub a young one of the PC is left alone
            self.assertEqual([c.args[0]["id"] for c in fail.call_args_list], ["gh"])

    def test_github_makes_one_only_when_the_stock_is_empty(self):
        w, n = e("building", id="w"), e("queued", id="n")

        def job(q, hours=0, left=None):
            return b.backup(q, {"w": ("ep60-w", hours)}, left, self.DAY)
        self.assertIsNone(job([e("ready"), n]))
        self.assertIsNone(job([e("approved"), w], 30))
        self.assertEqual(job([w, n], 30), ("take", w))      # prepared yesterday, the PC stayed off
        self.assertIsNone(job([w, n], 3))                   # the PC is at it
        self.assertEqual(job([n]), ("build", n))
        self.assertIsNone(job([n], left=1100))              # the posting of the other 11 days must stay covered
        self.assertIsNotNone(job([n], left=1300))
        self.assertIsNone(job([]))

    def test_a_new_folder_skips_numbers_that_wait_for_the_pc(self):
        from unittest import mock
        queue = [dict(e("building", id="w"), topic="w", updated=datetime.now(timezone.utc).isoformat()), dict(e("queued", id="n"), topic="n")]
        with mock.patch.object(b, "PC", True), mock.patch.object(b, "site", return_value=queue), mock.patch.object(b, "set_status"), \
                mock.patch.object(b, "handed_over", return_value={"w": ("ep60-w", 1)}), mock.patch.object(b, "build", return_value=(0, "ep61-n")) as build:
            b.prepare()
        self.assertEqual(build.call_args.args[1], [60])

    def pc(self, idle=False, ids=(), now=False, online=True, unsent=False, keys=True, new=0, failed=False):
        """What the PC does: the entries it renders, how often it looks for a new reel to make, whether it uses the network."""
        from unittest import mock
        import render_pc as r
        todo, count = list(ids), []

        def make():
            if len(count) == new:
                return False
            todo.append(f"new{len(count)}")
            count.append(1)
            return True
        with mock.patch.multiple(r, page=mock.Mock(), idle=mock.Mock(return_value=idle), git=mock.Mock(), home=mock.Mock(), waiting=lambda: list(todo), say=mock.Mock(),
                                 send=mock.Mock(), keys={"k": 1} if keys else {}, fetch=mock.Mock(return_value=online), fresh=lambda name, s: name == ".fetched" or failed,
                                 made=mock.Mock(return_value={"x": not unsent}), one=mock.Mock(side_effect=todo.remove), make_next=mock.Mock(side_effect=make)), \
                mock.patch.object(r.os, "name", "test"), mock.patch.object(r.socket, "socket"):  # a real render may be running
            r.main(now)
            return [c.args[0] for c in r.one.call_args_list], r.make_next.call_count, r.fetch.called

    def test_the_pc_leaves_a_user_alone(self):
        self.assertEqual(self.pc(ids="a"), ([], 0, False))                     # in use: not even the network
        self.assertEqual(self.pc(ids="a", unsent=True), ([], 0, True))         # a film made offline is still uploaded
        self.assertEqual(self.pc(idle=True, ids="ab", new=1), (["a", "b", "new0"], 2, True))
        self.assertEqual(self.pc(idle=True, ids="a", new=1, failed=True), (["a"], 0, True))  # pause after a failure
        self.assertEqual(self.pc(now=True, new=1, failed=True), (["new0"], 2, True))          # a click tries at once

    def test_one_click_fills_the_stock(self):
        self.assertEqual(self.pc(now=True, new=4), (["new0", "new1", "new2", "new3"], 5, True))
        self.assertEqual(self.pc(now=True, ids="ab", online=False, new=4), (["a", "b"], 0, True))  # offline: only what is prepared
        self.assertEqual(self.pc(now=True, ids="a", keys=False, new=4), (["a"], 0, True))           # without keys: only what GitHub prepared

    @unittest.skipUnless(__import__("os").name == "nt", "Windows encryption")
    def test_the_keys_are_stored_encrypted(self):
        import os, tempfile
        from unittest import mock
        import keys_pc as k
        d = tempfile.mkdtemp()
        with mock.patch.multiple(k, HOME=d, CLAUDE_HOME=d, FILE=os.path.join(d, "keys.dat")):
            self.assertEqual(k.load(), {})
            k.save({n: "secret-" + n for n in k.NAMES})
            with open(k.FILE, "rb") as f:
                self.assertNotIn(b"secret", f.read())
            self.assertEqual(k.load()["REELS_TOKEN"], "secret-REELS_TOKEN")

    @unittest.skipUnless(__import__("os").name == "nt", "Windows encryption")
    def test_the_key_window_reads_what_was_copied_and_goes_on_after_a_stop(self):
        import os, tempfile
        from unittest import mock
        import keys_pc as k
        d, site, voice, claude = tempfile.mkdtemp(), "ab" * 32, "AIza" + "x" * 35, "sk-ant-oat01-" + "y" * 60

        def window(copied, typed):
            with mock.patch.multiple(k, HOME=d, CLAUDE_HOME=d, FILE=os.path.join(d, "keys.dat"), clipboard=mock.Mock(side_effect=copied), forget=mock.Mock(),
                                     works=mock.Mock(return_value=None)), mock.patch.object(k.subprocess, "run"), mock.patch("builtins.input", side_effect=typed):
                return k.ask(), k.load()
        self.assertEqual(window(["something else", f" {site}\n"], ["", "", "x"]), (False, {}))  # a wrong copy is noticed; stopped at the second key
        done, keys = window([voice, claude[:40] + "\r\n" + claude[40:]], ["", "", ""])          # goes on there; Claude's key copied over two lines
        self.assertTrue(done)
        self.assertEqual(keys, dict(zip(k.NAMES, (site, voice, claude))))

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
