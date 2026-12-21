"""The patches to PoB2: they fit, or they say that PoB2 changed."""
import unittest

from pob import HITS_END, Problem, count_every_hit


class EveryHit(unittest.TestCase):
    def test_goes_after_the_function_it_wraps(self):
        original = "local function numberOfHitsToDie(output, actor, DamageIn)\nend\n"
        self.assertTrue(count_every_hit(original + HITS_END).startswith(original))

    def test_stops_when_pob2_changed_the_code(self):
        with self.assertRaises(Problem):
            count_every_hit(HITS_END)


if __name__ == "__main__":
    unittest.main()
