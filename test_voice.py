import os
import unittest

import voice as v


class Align(unittest.TestCase):
    def test_lines_drop_dashes(self):
        self.assertEqual(v.script_lines("Newton Crane Industries – Engineering\n\n Hi!\r\n"),
                         [["Newton", "Crane", "Industries", "Engineering"], ["Hi!"]])

    def test_matched_and_spread(self):
        lines = [["Welcome", "to", "Episode", "12!"], ["Next,", "Cross", "Travel!"]]
        heard = [("Welcome", 0.0, 0.4), ("to", 0.4, 0.5), ("episode", 0.5, 1.0), ("twelve", 1.0, 1.4),
                 ("Next", 2.0, 2.3), ("cross", 2.3, 2.6), ("travel", 2.6, 3.0)]
        out = v.align(lines, heard)
        self.assertEqual(out[0][0], ["Welcome", 0.0, 0.4])
        self.assertEqual(out[0][3], ["12!", 1.0, 2.0])   # spelled differently: fills the gap to the next match
        self.assertEqual(out[1][2], ["Travel!", 2.6, 3.0])

    def test_off_script_fails(self):
        with self.assertRaises(ValueError):
            v.align([["one", "two", "three", "four", "five"]], [("one", 0, 1), ("banana", 1, 2)])

    def test_unmatched_at_end_uses_last_word_end(self):
        out = v.align([["a", "b", "c", "d", "e", "zz"]], [("a", 0, 1), ("b", 1, 2), ("c", 2, 3), ("d", 3, 4), ("e", 4, 5), ("x", 5, 6)])
        self.assertEqual(out[0][5], ["zz", 5, 6])


if __name__ == "__main__":
    unittest.main()


class Trim(unittest.TestCase):
    def test_cuts_long_silence_keeps_speech(self):
        import array
        rate = 1000
        a = array.array("h", [0] * 12000 + [5000] * 2000 + [0] * 3000)  # 12 s silence, 2 s "speech", 3 s silence
        out = array.array("h", v.trim(a.tobytes(), rate))
        self.assertEqual(out.count(5000), 2000)
        self.assertLess(len(out), 2000 + 700)  # only the short lead and tail pads are left


class CutToScript(unittest.TestCase):
    def test_cuts_spoken_preamble_and_shifts_times(self):
        import tempfile, wave as wv
        path = os.path.join(tempfile.mkdtemp(), "v.wav")
        with wv.open(path, "wb") as w:
            w.setnchannels(1); w.setsampwidth(2); w.setframerate(1000); w.writeframes(b"\x88\x13" * 20000)  # 20 s of sound
        words = [[["How", 12.0, 12.5], ["can", 12.5, 13.0]], [["Newton", 15.0, 16.0]]]
        out, secs = v.cut_to_script(path, words, [("Say", 0.5, 1.0), ("How", 12.0, 12.5)])
        self.assertEqual(out[0][0], ["How", 0.3, 0.8])
        self.assertAlmostEqual(secs, 16.5 - 11.7, places=2)
        with wv.open(path) as w:
            self.assertEqual(w.getnframes(), 4800)

    def test_drops_noise_burst_after_last_word(self):
        import tempfile, wave as wv
        path = os.path.join(tempfile.mkdtemp(), "v.wav")
        loud, quiet = b"\x88\x13", b"\x00\x00"
        with wv.open(path, "wb") as w:  # speech to 2.0 s, a short gap, then a burst like Gemini's
            w.setnchannels(1); w.setsampwidth(2); w.setframerate(1000)
            w.writeframes(loud * 2000 + quiet * 60 + loud * 200 + quiet * 740)
        _, secs = v.cut_to_script(path, [[["Movement.", 1.5, 1.98]]], [("Movement.", 1.5, 1.98)])
        self.assertLess(secs, 2.1)  # ends in the gap, before the burst at 2.06 s

    def test_drops_noise_burst_right_after_last_word(self):
        import array, math, random, tempfile, wave as wv
        path, rate, rnd = os.path.join(tempfile.mkdtemp(), "v.wav"), 24000, random.Random(1)
        voice = [int(20000 * math.sin(k * 0.05)) for k in range(rate)]        # 0.0-1.0 s
        murmur = [int(1500 * math.sin(k * 0.05)) for k in range(rate // 50)]  # 20 ms gap that never gets silent
        noise = [rnd.randint(-24000, 24000) for _ in range(rate // 20)]       # 50 ms, as in the wheel grip Short
        with wv.open(path, "wb") as w:
            w.setnchannels(1); w.setsampwidth(2); w.setframerate(rate)
            w.writeframes(array.array("h", voice + murmur + noise + [0] * 9600).tobytes())
        _, secs = v.cut_to_script(path, [[["Movement.", 0.6, 0.9]]], [("Movement.", 0.6, 0.9)])
        self.assertAlmostEqual(secs, 1.02, delta=0.006)
        with wv.open(path) as w:
            out = array.array("h", w.readframes(w.getnframes()))
        self.assertLess(max(map(abs, out[-20:])), 200)  # faded out, no click
