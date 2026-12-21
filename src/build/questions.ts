import { CHARMS_IN_USE, isCharm } from '@/domain/game'
import { toggled } from '@/domain/lists'
import { isItem, type Test } from '@/domain/tests'
import {
  doesDamage,
  isSamePart,
  prefixOf,
  skillPartsOf,
  type SkillNumbers,
  type SkillPart,
} from '@/domain/numbers'
import type { Me, Measured } from '@/engine/types'
import type { Plan } from '@/stores/plans'
import type { Selection } from '@/stores/page'

export type Setup = Omit<Measured, 'changes'>

/** Charms count as in use once you test one or look at what could go there. */
export const usesCharm = (tests: Test[], selection: Selection | null) =>
  [
    selection?.kind === 'item' ? selection.slot : '',
    ...tests.filter(isItem).map(({ change }) => change.slot),
  ].some(isCharm)

/** The main skill a build names, and its part. */
export type Start = Pick<Me, 'main' | 'mainPart'>

/** The numbers to start with: the damage of your main skill, and what it takes to kill you. A start, not a ranking. */
export const startingNumbers = ({ main, mainPart = 1 }: Start) => [
  ...(main ? [`${main}|${mainPart}|damage`] : []),
  'TotalEHP',
  'Life',
  'EnergyShield',
  'Mana',
  'FireResist',
  'ColdResist',
  'LightningResist',
  'ChaosResist',
]
export const pickedOf = (start: Start, plan: Plan) => plan.numbers ?? startingNumbers(start)

/** The parts of skills your numbers are about. The first is the main one. */
const partsOfPlan = (start: Start, plan: Plan) =>
  skillPartsOf([...pickedOf(start, plan), ...plan.extra])
/** The skill you picked as the main one, or else the one the build names. */
export const mainSkillOf = (start: Start, plan: Plan) =>
  partsOfPlan(start, plan)[0]?.skill ?? start.main

/** The damage of the part you pick as the main one goes first, in place of the damage of the main one before. */
export function withMain(picked: string[], part: SkillPart) {
  const damage = `${prefixOf(part)}damage`
  const [before] = skillPartsOf(picked)
  const replaced = before && `${prefixOf(before)}damage`
  return [damage, ...picked.filter((id) => id !== damage && id !== replaced)]
}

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
 * damage. PoB2 counts one part at a time, and a support can help one part and hurt another.
 */
export function partsAbout(ids: string[], skill: string, skills: SkillNumbers[] = []): SkillPart[] {
  const yours = skillPartsOf(ids).filter((part) => part.skill === skill)
  const hitting = skills
    .filter((part) => part.skill === skill && doesDamage(part))
    .map(({ part }) => ({ skill, part }))
  return [...yours, ...hitting.filter((part) => !yours.some((each) => isSamePart(each, part)))]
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

export const changesOf = (tests: Test[]) => tests.map(({ change }) => change)
