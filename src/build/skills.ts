import { extraSkills, groupOf, skillInstead, type Test } from '@/domain/tests'
import type { Me, OwnSkill } from '@/engine/types'
import type { Selection } from '@/stores/page'
import type { Build } from './build'

/** A skill has two sockets to begin with and five at most, and a new one is counted with two. */
export const NEW_SOCKETS = 2
const MOST_SOCKETS = 5

export const supportsIn = ({ gems }: OwnSkill) => gems.filter((gem) => gem.support)
/** GGG's import knows how many sockets are empty. A code doesn't, so there is always one more to try. */
const emptyIn = (skill: OwnSkill) => skill.free ?? (supportsIn(skill).length < MOST_SOCKETS ? 1 : 0)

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

export interface MeasuredSkill {
  /** The skill you have, the way PoB2 is asked about it. */
  own: string
  name: string
}
/** The skills the numbers can be about. */
export const measurableSkills = ({ me, tests, setup, numbers }: Build): MeasuredSkill[] =>
  me.skills
    .map(({ name }) => ({ own: name, name: skillInstead(tests, name)?.name ?? name }))
    .filter(
      ({ own, name }) => own === setup.skill || (numbers && groupOf(numbers.groups, name)?.hits)
    )
