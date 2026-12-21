"""What the packer changes in PoB2's files on the way to the browser."""
import unittest

from pack import unmarked


class Unmarked(unittest.TestCase):
    def test_empties_the_marker_line_of_pob2s_launcher(self):
        self.assertEqual(unmarked(b"#@ SimpleGraphic\nlocal a = 1"), b"\nlocal a = 1")

    def test_keeps_a_line_for_the_shell(self):
        self.assertEqual(unmarked(b"#!/usr/bin/lua\nprint(1)"), b"#!/usr/bin/lua\nprint(1)")

    def test_keeps_the_length_operator(self):
        self.assertEqual(unmarked(b"local n = #list\nreturn #n"), b"local n = #list\nreturn #n")


if __name__ == "__main__":
    unittest.main()
