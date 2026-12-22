import { partsOfList } from '@/build/answers'
import { useBuild } from '@/build/build'
import { isSaidUnderRow } from '@/domain/limits'
import { byGroup, spaced, type Names } from '@/domain/names'
import { commonMoves, movesOf, twinsOf } from '@/domain/moves'
import { byChange, prefixOf, skillPartsOf, writeChange, type Values } from '@/domain/numbers'
import type { Moves } from '@/engine/types'
import { usePage } from '@/stores/page'
import { useShownColumns, type ListView } from './list'

const movesIn = (names: Names, rows: Moves[]) => (id: string) => {
  const info = names.infoOf(id)
  return !!info && rows.some(({ diff }) => !!writeChange(info, diff?.[id]).text)
}

/**
 * A column for each number you picked, or put in the lists, that any of these rows moves, and one for each number most
 * rows move, so that is said once instead of under every row. A list about a skill opens with the damage of each part of
 * it. None for a number you took out. Resistances and movement speed stand under the rows until you put one in with
 * Columns, as they would leave no room for the rest. The columns of one part of a skill stand together, with room between
 * parts.
 */
export function useListView(
  rows: Moves[],
  about: Omit<ListView, 'chosen' | 'columns' | 'cells' | 'twins'> = {}
): ListView {
  const build = useBuild()
  const { picked, extra, hidden, names, main } = build
  const skill = about.skill ?? main
  const parts = about.skill
    ? partsOfList(build, skill)
    : skillPartsOf([...picked, ...extra]).filter((part) => part.skill === skill)
  const damage = about.skill ? parts.map((part) => `${prefixOf(part)}damage`) : []
  const isUnderRow = (id: string) => isSaidUnderRow(id) && !extra.includes(id)
  const isShown = (id: string) => !hidden.includes(id) && !isUnderRow(id)
  const moved = [...new Set([...damage, ...picked, ...extra])]
    .filter(isShown)
    .filter(movesIn(names, rows))
  const chosen = byGroup(moved, names)
  // Most of the rows that open the list: the ones that move a number you picked, or else all.
  const first = chosen.length ? rows.filter((row) => chosen.some(movesIn(names, [row]))) : rows
  const most = about.isOnlyChosen ? [] : commonMoves(first, chosen, names).filter(isShown)
  const twins = twinsOf([...chosen, ...most], rows, names)
  const common = most.filter((id) => !twins[id])
  const columns = byGroup([...chosen, ...common], names)
  return {
    ...about,
    skill,
    isOnePart: parts.length < 2,
    chosen,
    columns,
    cells: spaced(columns, names),
    twins,
  }
}

/** Whether a row moves a number you picked, only other numbers PoB2 would show, or nothing. */
export function useReach({ chosen }: ListView) {
  const { names } = useBuild()
  return (moves: Moves) => {
    if (chosen.some(movesIn(names, [moves]))) return 'column' as const
    return movesOf(moves, [], names).length ? ('other' as const) : ('none' as const)
  }
}

/** Every number the rows move that has no column, the one most rows move first. */
export function useOtherMoves(rows: Moves[]) {
  const { names } = useBuild()
  const { columns } = useShownColumns()
  const counts = new Map<string, number>()
  for (const { diff = {} } of rows)
    for (const id of Object.keys(diff))
      if (!columns.includes(id) && movesIn(names, [{ diff }])(id))
        counts.set(id, (counts.get(id) ?? 0) + 1)
  return [...counts].toSorted((a, b) => b[1] - a[1]).map(([id]) => id)
}

/** The column the list is sorted by: the one you clicked, or else the first. */
export function useSortBy({ columns, hasPoints }: ListView) {
  const sortBy = usePage((page) => page.sortBy)
  if (sortBy === 'points' && hasPoints) return sortBy
  return sortBy && columns.includes(sortBy) ? sortBy : columns[0]
}

interface Sorted {
  diff?: Values
  points?: number
  name?: string
  text?: unknown
}
const nameOf = (row: Sorted) => row.name ?? (typeof row.text === 'string' ? row.text : '')
/** Best first by the column, then by the other columns, then by name. Nearest first by points. */
export function useOrder(view: ListView) {
  const { names } = useBuild()
  const sortBy = useSortBy(view)
  return (a: Sorted, b: Sorted) => {
    if (sortBy === 'points') {
      const nearer = (a.points ?? 0) - (b.points ?? 0)
      if (nearer) return nearer
    }
    for (const id of [sortBy, ...view.columns]) {
      if (!id || id === 'points') continue
      const order = byChange(id, names.infoOf(id))(a, b)
      if (order) return order
    }
    return nameOf(a).localeCompare(nameOf(b))
  }
}
