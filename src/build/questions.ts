import { CHARMS_IN_USE, isCharm } from '@/domain/game'
import { isItem, type Test } from '@/domain/tests'
import { skillPartsOf } from '@/domain/numbers'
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

/** The numbers to start with: the damage of your main skill, and what it takes to kill you. A start, not a ranking. */
export const startingNumbers = (main: string) => [
  ...(main ? [`${main}|1|damage`] : []),
  'TotalEHP',
  'Life',
  'EnergyShield',
  'Mana',
  'FireResist',
  'ColdResist',
  'LightningResist',
  'ChaosResist',
]
export const pickedOf = (me: Me, plan: Plan) => plan.numbers ?? startingNumbers(me.main)

interface About {
  me: Me
  plan: Plan
  set?: number
  charms: boolean
}
/**
 * What every question is measured with, apart from the changes. PoB2 measures one part of a skill as the main one, the
 * first you picked, and the others you picked next to it.
 */
export function setupOf({ me, plan, set, charms }: About): Setup {
  const [main, ...also] = skillPartsOf([...pickedOf(me, plan), ...plan.extra])
  return {
    skill: main?.skill ?? me.main,
    set: set ?? me.set,
    assume: true,
    ...(plan.act && { act: plan.act }),
    ...(charms && { when: CHARMS_IN_USE }),
    ...(plan.skip.length && { skip: plan.skip }),
    ...(main && { which: { [main.skill]: main.part } }),
    ...(also.length && { also }),
    ...(plan.enemy && { enemy: plan.enemy }),
  }
}

/** A list about one skill measures that skill, with the parts of it you picked. */
export function setupAbout(setup: Setup, picked: string[], skill: string): Setup {
  const { which: _, also: __, ...rest } = setup
  const [main, ...also] = skillPartsOf(picked).filter((part) => part.skill === skill)
  return {
    ...rest,
    skill,
    ...(main && { which: { [skill]: main.part } }),
    ...(also.length && { also }),
  }
}

export const changesOf = (tests: Test[]) => tests.map(({ change }) => change)
