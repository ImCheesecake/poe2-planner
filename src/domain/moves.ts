import type { Moves } from '@/engine/types'
import type { Names } from './names'
import { writeChange } from './numbers'

const moved = (names: Names, diff: Record<string, number>) => (id: string) => {
  const info = names.infoOf(id)
  return !!info && !!writeChange(info, diff[id]).text
}

/**
 * The numbers a change moves that are worth saying, in order: the ones asked for, the ones worked out here, then the ones
 * PoB2's own tooltip would show. Each once.
 */
export function movesOf({ diff = {}, shown = [] }: Moves, first: string[], names: Names) {
  const derived = Object.keys(diff).filter((id) => names.infoOf(id)?.derived)
  return [...new Set([...first, ...derived, ...shown])].filter(moved(names, diff))
}

/** "Effective hit pool +120", for each number a change moves that is worth saying. About a skill, its name goes. */
export const sayMoves = (moves: Moves, first: string[], names: Names, about?: string) =>
  movesOf(moves, first, names).map(
    (id) => `${names.sayName(id, about)} ${writeChange(names.infoOf(id)!, moves.diff?.[id]).text}`
  )
