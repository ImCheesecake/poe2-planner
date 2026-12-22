import type { Build } from '@/build/build'
import { damageSkills } from '@/build/questions'
import { skillPartsOf } from '@/domain/numbers'
import { isSkill } from '@/domain/tests'

/** The skills whose damage is worth saying: those you use, picked or test. The rest is mostly what a weapon brings. */
export function skillsToSay({ me, tests, picked, numbers }: Build) {
  const brought = (numbers?.groups ?? []).filter((group) => group.new)
  return new Set([
    ...damageSkills(me).map(({ name }) => name),
    ...skillPartsOf(picked).map(({ skill }) => skill),
    ...tests.filter(isSkill).map(({ name }) => name),
    ...brought.map(({ name }) => name),
  ])
}
