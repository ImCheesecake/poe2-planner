import { createContext, use } from 'react'
import type { Names } from '@/domain/names'
import type { Sidebar, SkillNumbers } from '@/domain/numbers'
import type { Test } from '@/domain/tests'
import type { Me, Numbers } from '@/engine/types'
import type { Character } from '@/stores/characters'
import { unpoint } from '@/stores/pointed'
import { changePlan, type Plan } from '@/stores/plans'
import type { Setup } from './questions'

export interface Build {
  character: Character
  me: Me
  plan: Plan
  tests: Test[]
  setup: Setup
  /** What the lists are measured with, which can count more than your character does. */
  listSetup: Setup
  /** The skill PoB2 measures first, with your tests. */
  main: string
  /** The numbers you picked, by id, named after a skill that takes the place of yours. */
  picked: string[]
  /** The numbers to start with, named the same way. */
  start: string[]
  /** The numbers only the lists show. */
  extra: string[]
  /** The numbers you took out of the lists. */
  hidden: string[]
  names: Names
  /** Every part of every skill, with your tests. */
  skills?: SkillNumbers[]
  /** The same without your tests. */
  before?: SkillNumbers[]
  /** The numbers of the character PoB2's sidebar shows. */
  you?: Sidebar
  /** The last numbers of the whole. */
  numbers?: Numbers
  /** Whether those are the numbers of what you test now. */
  isCurrent: boolean
  error?: string
}
export const BuildContext = createContext<Build | null>(null)
export function useBuild() {
  const build = use(BuildContext)
  if (!build) throw new Error('There is no build around this component.')
  return build
}

export function useChangeTests() {
  const { id } = useBuild().character
  return (tests: Test[]) => {
    unpoint()
    changePlan(id, { tests, startedOver: false })
  }
}
