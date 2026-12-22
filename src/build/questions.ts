import { CHARMS_IN_USE, isCharm } from '@/domain/game'
import { toggled } from '@/domain/lists'
import { isItem, type Test } from '@/domain/tests'
import {
  doesDamage,
  isSamePart,
  prefixOf,
  skillPartsOf,
  type Per,
  type SkillNumbers,
  type SkillPart,
  type Values,
} from '@/domain/numbers'
import type { Me, Measured, Numbers } from '@/engine/types'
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

const hitIdOf = (prefix: string) => `${prefix}AverageHit`
/**
 * One hit of a part whose damage is a second. A big slow hit and a small fast one have the same damage a second, but a
 * one-shot and the size of a bleed, ignite or poison follow the hit.
 */
export function hitOf(prefix: string, { per, now }: { per: Per; now: Values }) {
  const id = hitIdOf(prefix)
  return per === 'second' && now[id] ? id : undefined
}
/** The damage of a part, and its hit where that is a number of its own. */
const damageIdsOf = (prefix: string, measured?: { per: Per; now: Values }) => {
  const hit = measured && hitOf(prefix, measured)
  return [`${prefix}damage`, ...(hit ? [hit] : [])]
}

type Measuring = Pick<Numbers, 'prefix' | 'per' | 'now'>
/**
 * The numbers to start with: the damage of your main skill, and what it takes to kill you. A start, not a ranking. Its hit
 * comes with the numbers PoB2 measured for it.
 */
export function startingNumbers({ main, mainPart = 1 }: Start, measured?: Measuring) {
  const prefix = `${main}|${mainPart}|`
  const isOfMain = measured?.prefix === prefix
  return [
    ...(main
      ? damageIdsOf(prefix, isOfMain ? { per: measured.per.now, now: measured.now } : undefined)
      : []),
    'TotalEHP',
    'Life',
    'EnergyShield',
    'Mana',
    'FireResist',
    'ColdResist',
    'LightningResist',
    'ChaosResist',
  ]
}
export const pickedOf = (start: Start, plan: Plan, measured?: Measuring) =>
  plan.numbers ?? startingNumbers(start, measured)

/** The parts of skills your numbers are about. The first is the main one. */
const partsOfPlan = (start: Start, plan: Plan) =>
  skillPartsOf([...pickedOf(start, plan), ...plan.extra])
/** The skill you picked as the main one, or else the one the build names. */
export const mainSkillOf = (start: Start, plan: Plan) =>
  partsOfPlan(start, plan)[0]?.skill ?? start.main

/**
 * The damage of the part you pick as the main one goes first, in place of the damage of the main one before. Its hit
 * takes the place of the hit before, if you had that.
 */
export function withMain(picked: string[], part: SkillNumbers) {
  const [before] = skillPartsOf(picked)
  const old = before ? [`${prefixOf(before)}damage`, hitIdOf(prefixOf(before))] : []
  const [damage = '', hit] = damageIdsOf(prefixOf(part), part)
  const fresh = [damage, ...(hit && picked.includes(old[1] ?? '') ? [hit] : [])]
  return [...fresh, ...picked.filter((id) => !old.includes(id) && !fresh.includes(id))]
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

export const changesOf = (tests: Test[]) => tests.map(({ change }) => change)
