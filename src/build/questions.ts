import { skillsInUse } from '@/domain/skills-in-use'
import { CHARMS_IN_USE, isCharm } from '@/domain/game'
import { toggled } from '@/domain/lists'
import { isItem, type Test } from '@/domain/tests'
import {
  doesDamage,
  isSamePart,
  parseId,
  prefixOf,
  skillPartsOf,
  type SkillNumbers,
  type SkillPart,
} from '@/domain/numbers'
import type { Me, Measured } from '@/engine/types'
import type { Plan } from '@/stores/plans'

export type Setup = Omit<Measured, 'changes'>

/** Your character counts charms as in use once you test one. */
export const usesCharm = (tests: Test[]) =>
  tests.filter(isItem).some(({ change }) => isCharm(change.slot))
/** A list about a charm counts them too, and your character stays as it is while you look. */
export const setupOfList = (setup: Setup, slot = ''): Setup =>
  isCharm(slot) ? { ...setup, when: CHARMS_IN_USE } : setup

/** The skills a new plan starts with the damage of: the ones with the most supports. A start, not a ranking. */
const STARTING_SKILLS = 3
const SURVIVAL = [
  'TotalEHP',
  'Life',
  'EnergyShield',
  'Mana',
  'FireResist',
  'ColdResist',
  'LightningResist',
  'ChaosResist',
]

const damageOf = (part: SkillPart) => `${prefixOf(part)}damage`
/** The skills in use that do damage. */
export const damageSkills = ({ skills }: Pick<Me, 'skills'>) =>
  skillsInUse(skills.filter(({ hits }) => hits))

/** The numbers to start with: the damage of the skills with the most supports, and what keeps you alive. */
export function startingNumbers(me: Pick<Me, 'skills'>) {
  const most = damageSkills(me).toSorted((a, b) => b.gems.length - a.gems.length)
  const starting = most.slice(0, STARTING_SKILLS)
  return [...starting.map(({ name, part }) => damageOf({ skill: name, part })), ...SURVIVAL]
}
export const pickedOf = (me: Pick<Me, 'skills'>, plan: Plan) => plan.numbers ?? startingNumbers(me)

const isOfSkill = (id: string) => !!parseId(id).skill
/** Puts the damage of a skill among your numbers, before those of the character, or takes every number of it out. */
export function withSkill(picked: string[], part: SkillPart) {
  const others = picked.filter((id) => parseId(id).skill?.skill !== part.skill)
  if (others.length < picked.length) return others
  return [...picked.filter(isOfSkill), damageOf(part), ...picked.filter((id) => !isOfSkill(id))]
}

/** The parts of skills your numbers are about. PoB2 measures the first as its main one. */
const partsOfPlan = (me: Me, plan: Plan) => skillPartsOf([...pickedOf(me, plan), ...plan.extra])

interface Switches {
  me: Pick<Me, 'ticked'>
  plan: Plan
  /** The character came as a code. */
  isCode: boolean
}
/**
 * The boxes a pasted code ticks start off: poe.ninja's codes tick the same ones for every character, also where the
 * build can't keep them up. An import has only the boxes its owner ticked.
 */
const startsOff = ({ me, isCode }: Omit<Switches, 'plan'>, name: string) =>
  isCode && me.ticked.includes(name)
/** What is switched off: what you switched off, and the boxes of a code you didn't switch on. */
const switchedOff = ({ me, plan, isCode }: Switches) => [
  ...plan.skip,
  ...me.ticked.filter((name) => startsOff({ me, isCode }, name) && !plan.tick?.includes(name)),
]
/** Switches a situation or a box on or off. */
export const flipped = (switches: Switches, name: string): Partial<Plan> =>
  startsOff(switches, name)
    ? { tick: toggled(switches.plan.tick ?? [], name) }
    : { skip: toggled(switches.plan.skip, name) }

interface About extends Switches {
  me: Me
  set?: number
  charms: boolean
}
/**
 * What every question is measured with, apart from the changes. PoB2 measures one part of a skill as the main one, the
 * first you picked, and the others you picked next to it.
 */
export function setupOf({ me, plan, set, charms, isCode }: About): Setup {
  const [main, ...also] = partsOfPlan(me, plan)
  const skip = switchedOff({ me, plan, isCode })
  return {
    skill: main?.skill ?? me.main,
    set: set ?? me.set,
    assume: true,
    ...(plan.act && { act: plan.act }),
    ...(charms && { when: CHARMS_IN_USE }),
    ...(skip.length && { skip }),
    ...(main && { which: { [main.skill]: main.part } }),
    ...(also.length && { also }),
    ...(plan.enemy && { enemy: plan.enemy }),
  }
}

/**
 * The parts of a skill a list about it measures: the ones among your numbers first, then every other part that does
 * damage, or every part of a skill that does none, like Blasphemy and its curse. PoB2 counts one part at a time, and a
 * support can help one part and hurt another.
 */
export function partsAbout(ids: string[], skill: string, skills: SkillNumbers[] = []): SkillPart[] {
  const yours = skillPartsOf(ids).filter((part) => part.skill === skill)
  const ofSkill = skills.filter((part) => part.skill === skill)
  const measured = ofSkill.some(doesDamage) ? ofSkill.filter(doesDamage) : ofSkill
  const others = measured.map(({ part }) => ({ skill, part }))
  return [...yours, ...others.filter((part) => !yours.some((each) => isSamePart(each, part)))]
}

/** A list about one skill measures that skill, the first of the parts as PoB2's main one. */
export function setupAbout(setup: Setup, skill: string, parts: SkillPart[]): Setup {
  const { which: _, also: __, ...rest } = setup
  const [main, ...also] = parts
  return {
    ...rest,
    skill,
    ...(main && { which: { [skill]: main.part } }),
    ...(also.length && { also }),
  }
}

/**
 * What your changes do is measured on every skill you use, picked or not: an item or a node can help one and hurt another.
 */
export function setupOfChanges(setup: Setup, me: Pick<Me, 'skills'>): Setup {
  const { skill: main, also = [] } = setup
  const known = new Set([main, ...also.map(({ skill }) => skill)])
  const more = damageSkills(me)
    .filter(({ name }) => !known.has(name))
    .map(({ name, part }) => ({ skill: name, part }))
  return more.length ? { ...setup, also: [...also, ...more] } : setup
}

export const changesOf = (tests: Test[]) => tests.map(({ change }) => change)
