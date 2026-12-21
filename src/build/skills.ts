import { extraSkills, skillInstead, type Test } from '@/domain/tests'
import type { Me, OwnSkill } from '@/engine/types'
import type { Selection } from '@/stores/page'

/** A skill has two sockets to begin with, and a new one is counted with two. */
export const NEW_SOCKETS = 2

export const supportsIn = ({ gems }: OwnSkill) => gems.filter((gem) => gem.support)
/**
 * GGG's import knows how many sockets are empty. A code doesn't, so a skill has the sockets with a support in, and at least
 * the two every skill has.
 */
const emptyIn = (skill: OwnSkill) =>
  skill.free ?? Math.max(0, NEW_SOCKETS - supportsIn(skill).length)

interface Skills {
  me: Me
  tests: Test[]
}
/** The skill of yours that has this name now, also when you test another one in its place. */
const ownSkill = ({ me, tests }: Skills, name: string) =>
  me.skills.find((skill) => skill.name === name || skillInstead(tests, skill.name)?.name === name)

export function roomIn(skills: Skills, name: string) {
  const skill = ownSkill(skills, name)
  return skill ? supportsIn(skill).length + emptyIn(skill) : NEW_SOCKETS
}

/** Where you test another skill than this one. */
export function placeOfSkill(skills: Skills, name: string): Selection {
  const skill = ownSkill(skills, name)
  return skill ? { kind: 'skill', instead: skill.name } : { kind: 'extraSkill', tested: name }
}

export const isThere = ({ me, tests }: Skills, name: string) =>
  !!ownSkill({ me, tests }, name) || extraSkills(tests).some((test) => test.name === name)
