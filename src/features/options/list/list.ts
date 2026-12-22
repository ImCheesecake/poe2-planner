import { createContext, use } from 'react'
import type { Values } from '@/domain/numbers'

/** The columns of a list, and whether it has one for points. */
export interface ListView {
  /**
   * The numbers you picked, and the damage of the skill a list is about, that the rows move. Whether a row moves one of these
   * sorts it into a group.
   */
  chosen: string[]
  /** Those, then the numbers most rows move. */
  columns: string[]
  /** The columns, with a null for room between those of two parts. */
  cells: (string | null)[]
  /** Numbers that say the same as a column in most rows, with that column. The rows where they differ say them. */
  twins: Record<string, string>
  hasPoints?: boolean
  /** Only numbers you picked get a column, and a row that moves one says no other but the ones that stand under it. */
  isOnlyChosen?: boolean
  /** The skill the rows are measured on, which they need not name. */
  skill?: string
  /** Whether they are measured on one part of it, which they need not name either. */
  isOnePart?: boolean
}
export const ListViewContext = createContext<ListView>({
  chosen: [],
  columns: [],
  cells: [],
  twins: {},
})
export const useShownColumns = () => use(ListViewContext)

interface MeasuredFrom {
  /** The numbers the rows are measured against. */
  base?: Values
}
export const MeasuredFromContext = createContext<MeasuredFrom>({})
export const useMeasuredFrom = () => use(MeasuredFromContext)
