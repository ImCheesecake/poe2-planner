import { createContext, use } from 'react'
import type { Values } from '@/domain/numbers'

/** The columns of a list, and whether it has one for points. */
export interface ListView {
  /** The numbers you picked that the rows move. Whether a row moves one of these sorts it into a group. */
  chosen: string[]
  /** Those, then the numbers most rows move. */
  columns: string[]
  /** The columns, with a null for room between those of two parts. */
  cells: (string | null)[]
  /** Numbers most rows move that say the same as a column in every row, so they have none of their own. */
  twins: string[]
  hasPoints?: boolean
  /** The skill every row is measured on one part of, which the rows need not name. */
  skill?: string
}
export const ListViewContext = createContext<ListView>({
  chosen: [],
  columns: [],
  cells: [],
  twins: [],
})
export const useShownColumns = () => use(ListViewContext)

interface MeasuredFrom {
  /** The numbers the rows are measured against. */
  base?: Values
}
export const MeasuredFromContext = createContext<MeasuredFrom>({})
export const useMeasuredFrom = () => use(MeasuredFromContext)
