"""The patches to PoB2: they fit, or they say that PoB2 changed."""
import unittest

from pob import HITS_END, TRAP_CHECK, Problem, count_every_hit, count_trap_damage


class TrapDamage(unittest.TestCase):
    def test_tags_explosions_as_traps(self):
        patched = count_trap_damage(f"before\n\t{TRAP_CHECK}\nafter")
        self.assertIn("SkillType.TriggeredByTrap", patched)

    def test_leaves_a_pob2_alone_that_tags_them_itself(self):
        source = f"{TRAP_CHECK}\nif skillTypes[SkillType.ThrowsTrap] or skillTypes[SkillType.TriggeredByTrap] then"
        self.assertEqual(count_trap_damage(source), source)

    def test_stops_when_pob2_changed_the_code(self):
        with self.assertRaises(Problem):
            count_trap_damage("something else")


class EveryHit(unittest.TestCase):
    def test_goes_after_the_function_it_wraps(self):
        original = "local function numberOfHitsToDie(output, actor, DamageIn)\nend\n"
        self.assertTrue(count_every_hit(original + HITS_END).startswith(original))

    def test_stops_when_pob2_changed_the_code(self):
        with self.assertRaises(Problem):
            count_every_hit(HITS_END)


if __name__ == "__main__":
    unittest.main()
