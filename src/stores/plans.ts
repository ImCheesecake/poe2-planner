import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { Test } from '@/domain/tests'
import { inTab } from './storage'

/** What you test on a character, and what you set for it. */
export interface Plan {
  tests: Test[]
  /** The skill the numbers are about. */
  skill?: string
  act?: number
  /** Situations that are switched off. */
  skip: string[]
  /** Which part of a skill to measure. */
  which: Record<string, number>
  /** The version of the character it was made for. */
  version?: string
  /** A new import took your tests. */
  startedOver?: boolean
}
const EMPTY: Plan = { tests: [], skip: [], which: {} }

export const usePlans = create<{ plans: Record<string, Plan | undefined> }>()(
  persist(() => ({ plans: {} }), { name: 'poe2-planner.plans', storage: inTab })
)
export const planOf = (id: string) => usePlans.getState().plans[id] ?? EMPTY
export const usePlan = (id: string) => usePlans(({ plans }) => plans[id] ?? EMPTY)

export const changePlan = (id: string, change: Partial<Plan>) =>
  usePlans.setState(({ plans }) => ({ plans: { ...plans, [id]: { ...planOf(id), ...change } } }))
export const changeAllTests = (change: (tests: Test[]) => Test[]) =>
  usePlans.setState(({ plans }) => ({
    plans: Object.fromEntries(
      Object.entries(plans).map(([id, plan]) => [
        id,
        plan && { ...plan, tests: change(plan.tests) },
      ])
    ),
  }))
export const removePlan = (id: string) =>
  usePlans.setState(({ plans: { [id]: _, ...plans } }) => ({ plans }))

/** After a new import the gear, nodes and act are other ones, so what you set for it goes. */
export function followVersion(id: string, version: string) {
  const { version: old, tests } = planOf(id)
  if (old !== version)
    changePlan(id, {
      ...EMPTY,
      skill: undefined,
      act: undefined,
      version,
      startedOver: tests.length > 0,
    })
}
