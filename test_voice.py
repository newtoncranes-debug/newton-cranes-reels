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
