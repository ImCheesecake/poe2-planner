import { useQuery } from '@tanstack/react-query'
import { useMemo, type ReactNode } from 'react'
import { namesFrom } from '@/domain/names'
import { followed, renamed } from '@/domain/numbers'
import { skillInstead } from '@/domain/tests'
import { pobQuery } from '@/engine/queries'
import type { Me, Numbers } from '@/engine/types'
import type { Character } from '@/stores/characters'
import { usePage } from '@/stores/page'
import { usePlan } from '@/stores/plans'
import { BuildContext, type Build } from './build'
import {
  changesOf,
  pickedOf,
  setupOf,
  setupOfChanges,
  setupOfList,
  startingNumbers,
  usesCharm,
} from './questions'

const NOBODY: Me = {
  class: '',
  ascendancy: '',
  level: 0,
  main: '',
  set: 1,
  enemy: '',
  items: {},
  skills: [],
  numbers: [],
  ticked: [],
}

/** Until every part of every skill is measured, the main one is named from the numbers. */
const partsNamed = (numbers?: Numbers) => (numbers?.main ? [numbers.main] : [])

/** Numbers measured without a skill that takes the place of yours are named after it, so rows line up. */
function followMain(numbers: Numbers | undefined, from: string, to: string): Numbers | undefined {
  if (!numbers || from === to) return numbers
  return {
    ...numbers,
    now: followed(numbers.now, from, to),
    changes: numbers.changes.map((change) => ({
      ...change,
      without: change.without && followed(change.without, from, to),
    })),
  }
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
  const charms = usesCharm(plan.tests)
  const isCode = !character.isImport
  const setup = useMemo(
    () => setupOf({ me, plan, set, charms, isCode }),
    [me, plan, set, charms, isCode]
  )
  const slot = selection?.kind === 'item' ? selection.slot : undefined
  const listSetup = useMemo(() => setupOfList(setup, slot), [setup, slot])
  const question = { ...setup, changes: changesOf(plan.tests) }
  // The old numbers stay while PoB2 measures, but never those of another character.
  const keep = <T,>(old: T | undefined, query?: { queryKey: readonly unknown[] }) =>
    query?.queryKey[1] === character.id ? old : undefined

  const numbers = useQuery({
    ...pobQuery(character, { op: 'try', ...question, ...setupOfChanges(setup, me) }),
    enabled: opened.isSuccess,
    placeholderData: keep,
  })
  const skills = useQuery({
    ...pobQuery(character, { op: 'numbers', ...question }),
    enabled: opened.isSuccess,
    placeholderData: keep,
  })
  // Without your tests, in the same setup: what the character sheet compares with.
  const before = useQuery({
    ...pobQuery(character, { op: 'numbers', ...setup, changes: [] }),
    enabled: opened.isSuccess,
    placeholderData: keep,
  })

  const error = (opened.error ?? numbers.error ?? skills.error)?.message
  const build = useMemo((): Build => {
    const main = skillInstead(plan.tests, setup.skill)?.name ?? setup.skill
    const follow = (ids: string[]) => ids.map((id) => renamed(id, setup.skill, main))
    return {
      character,
      me,
      plan,
      tests: plan.tests,
      setup,
      listSetup,
      main,
      picked: follow(pickedOf(me, plan)),
      start: follow(startingNumbers(me)),
      extra: follow(plan.extra),
      hidden: follow(plan.hidden ?? []),
      names: namesFrom(
        me.numbers,
        skills.data?.skills ?? partsNamed(numbers.data),
        skills.data?.you
      ),
      skills: skills.data?.skills,
      before: before.data?.skills,
      you: skills.data?.you,
      numbers: followMain(numbers.data, setup.skill, main),
      isCurrent: numbers.isSuccess && !numbers.isPlaceholderData,
      error,
    }
  }, [character, me, plan, setup, listSetup, numbers, skills.data, before.data, error])
  return <BuildContext value={build}>{children}</BuildContext>
}
