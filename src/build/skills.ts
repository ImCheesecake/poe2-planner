import { extraSkills, skillInstead, type Test } from '@/domain/tests'
import type { Me, OwnSkill } from '@/engine/types'
import type { Selection } from '@/stores/page'

/** A skill has two sockets to begin with, and a new one is counted with two. */
export const NEW_SOCKETS = 2
/** A Perfect Jeweller's Orb adds the fifth (CurrencyAddSkillGemSocket5 in PoB2's data). */
export const MOST_SOCKETS = 5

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
  /** The support sockets you say a skill has, by its name. */
  sockets?: Record<string, number>
}
/** The skill of yours that has this name now, also when you test another one in its place. */
const ownSkill = ({ me, tests }: Skills, name: string) =>
  me.skills.find((skill) => skill.name === name || skillInstead(tests, skill.name)?.name === name)

/** The sockets you set, but never fewer than the supports in it. */
export function roomIn(skills: Skills, name: string) {
  const skill = ownSkill(skills, name)
  const filled = skill ? supportsIn(skill).length : 0
  const said = skills.sockets?.[skill?.name ?? name]
  if (said !== undefined) return Math.max(said, filled)
  return skill ? filled + emptyIn(skill) : NEW_SOCKETS
}

/** The name the sockets of a skill are kept by: yours, also while you test another one in its place. */
export const socketsKey = (skills: Skills, name: string) => ownSkill(skills, name)?.name ?? name

/** Where you test another skill than this one. */
export function placeOfSkill(skills: Skills, name: string): Selection {
  const skill = ownSkill(skills, name)
  return skill ? { kind: 'skill', instead: skill.name } : { kind: 'extraSkill', tested: name }
}

export const isThere = ({ me, tests }: Skills, name: string) =>
  !!ownSkill({ me, tests }, name) || extraSkills(tests).some((test) => test.name === name)
