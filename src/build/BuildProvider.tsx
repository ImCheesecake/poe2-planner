import { useQuery } from '@tanstack/react-query'
import { useMemo, type ReactNode } from 'react'
import { skillInstead } from '@/domain/tests'
import { pobQuery } from '@/engine/queries'
import type { Me } from '@/engine/types'
import type { Character } from '@/stores/characters'
import { usePage } from '@/stores/page'
import { usePlan } from '@/stores/plans'
import { BuildContext, type Build } from './build'
import { changesOf, setupOf, usesCharm } from './questions'

const NOBODY: Me = {
  class: '',
  ascendancy: '',
  level: 0,
  main: '',
  set: 1,
  enemy: '',
  items: {},
  skills: [],
}

/** The character that is open, what you test on it, and the numbers of the whole. */
export function BuildProvider({
  character,
  children,
}: {
  character: Character
  children: ReactNode
}) {
  const plan = usePlan(character.id)
  const set = usePage((page) => page.set)
  const selection = usePage((page) => page.selection)
  const opened = useQuery(pobQuery(character, { op: 'me' }))
  const me = opened.data ?? NOBODY
  const charms = usesCharm(plan.tests, selection)
  const setup = useMemo(() => setupOf({ me, plan, set, charms }), [me, plan, set, charms])

  const numbers = useQuery({
    ...pobQuery(character, { op: 'try', ...setup, changes: changesOf(plan.tests) }),
    enabled: opened.isSuccess,
    // The old numbers stay while PoB2 measures, but never those of another character.
    placeholderData: (old, query) => (query?.queryKey[1] === character.id ? old : undefined),
  })

  const build = useMemo(
    (): Build => ({
      character,
      me,
      plan,
      tests: plan.tests,
      setup,
      main: skillInstead(plan.tests, setup.skill)?.name ?? setup.skill,
      numbers: numbers.data,
      isCurrent: numbers.isSuccess && !numbers.isPlaceholderData,
      error: (opened.error ?? numbers.error)?.message,
    }),
    [character, me, plan, setup, numbers, opened.error]
  )
  return <BuildContext value={build}>{children}</BuildContext>
}
