import unittest

from answer_end import AnswerEnd


class AnswerEndTests(unittest.TestCase):
    def test_keeps_preamble_and_cuts_junk_after_nested_object(self):
        end = AnswerEnd()
        piece = 'Before {"a":{"b":[{"c":"braces } { in string"}]}}'
        self.assertEqual(end.keep(piece + " extra {}"), piece)
        self.assertTrue(end.ended)
        self.assertEqual(end.keep("another piece"), "")

    def test_tracks_escapes_and_depth_across_pieces(self):
        end = AnswerEnd()
        pieces = ['preamble ', '{', '"a":"', '\\', '"}{', '\\', '\\', '","b":', '{}']
        for piece in pieces:
            self.assertEqual(end.keep(piece), piece)
            self.assertFalse(end.ended)
        self.assertEqual(end.keep("}after"), "}")
        self.assertTrue(end.ended)

    def test_text_without_an_object_never_ends(self):
        end = AnswerEnd()
        for piece in ["plain text ", "a stray } ", "and more"]:
            self.assertEqual(end.keep(piece), piece)
            self.assertFalse(end.ended)


if __name__ == "__main__":
    unittest.main()
