import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { Test } from '@/domain/tests'
import { inTab } from './storage'

/** What you test on a character, and what you set for it. */
export interface Plan {
  tests: Test[]
  /** The numbers you picked for the table and the lists, by id. Without a pick there is a start. */
  numbers?: string[]
  /** Numbers that only the lists show, to sort by. */
  extra: string[]
  /** Numbers you took out of the lists. */
  hidden?: string[]
  /** How many support sockets you say a skill has, by its name. */
  sockets?: Record<string, number>
  act?: number
  /** PoB2's choice of enemy, when it isn't the one in the character's settings. */
  enemy?: string
  /** Situations and settings that are switched off. */
  skip: string[]
  /** Boxes of a pasted code that are switched on. They start off. */
  tick?: string[]
  /** The version of the character it was made for. */
  version?: string
  /** A new import took your tests. */
  startedOver?: boolean
}
const EMPTY: Plan = { tests: [], extra: [], skip: [] }

type Plans = Record<string, Plan | undefined>
/** Plans saved before the numbers could be picked had one skill to measure and nothing to sort by. */
const fromVersion0 = (plans: Record<string, Partial<Plan> & { skill?: string; which?: object }>) =>
  Object.fromEntries(
    Object.entries(plans).map(([id, { skill: _, which: __, ...plan }]) => [
      id,
      { ...EMPTY, ...plan },
    ])
  )

export const usePlans = create<{ plans: Plans }>()(
  persist(() => ({ plans: {} }), {
    name: 'poe2-planner.plans',
    storage: inTab,
    version: 1,
    migrate: (saved, version) => {
      const { plans = {} } = (saved ?? {}) as { plans?: Parameters<typeof fromVersion0>[0] }
      return { plans: version < 1 ? fromVersion0(plans) : (plans as Plans) }
    },
  })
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

/**
 * After a new import the gear, nodes, act and sockets are other ones, so your tests go, and so do the sockets you set. The
 * numbers you picked stay.
 */
export function followVersion(id: string, version: string) {
  const { version: old, tests } = planOf(id)
  if (old !== version)
    changePlan(id, {
      tests: [],
      skip: [],
      act: undefined,
      sockets: undefined,
      version,
      startedOver: tests.length > 0,
    })
}
