import { CHARMS_IN_USE, isCharm } from '@/domain/game'
import { isItem, type Test } from '@/domain/tests'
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

interface About {
  me: Me
  plan: Plan
  set?: number
  charms: boolean
}
/** What every question is measured with, apart from the changes. */
export const setupOf = ({ me, plan, set, charms }: About): Setup => ({
  skill: plan.skill ?? me.main,
  set: set ?? me.set,
  assume: true,
  ...(plan.act && { act: plan.act }),
  ...(charms && { when: CHARMS_IN_USE }),
  ...(plan.skip.length && { skip: plan.skip }),
  ...(Object.keys(plan.which).length && { which: plan.which }),
})

export const changesOf = (tests: Test[]) => tests.map(({ change }) => change)
