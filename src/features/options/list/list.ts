import { createContext, use } from 'react'
import type { Values } from '@/domain/numbers'
import type { Test } from '@/domain/tests'
import type { Preview } from '@/stores/pointed'

/** The columns of a list, and whether it has one for points. */
export interface ListView {
  /** The numbers you picked that the rows move. Whether a row moves one of these sorts it into a group. */
  chosen: string[]
  /** Those, then the numbers most rows move. */
  columns: string[]
  hasPoints?: boolean
  /** The skill every row is measured on one part of, which the rows need not name. */
  skill?: string
}
export const ListViewContext = createContext<ListView>({ chosen: [], columns: [] })
export const useShownColumns = () => use(ListViewContext)

/** What a row would do to the table, from the tests the list is measured with. */
export type MakePreview = (name: string, diff?: Values) => Preview | undefined
interface MeasuredFrom {
  makePreview: MakePreview
  /** The numbers the rows are measured against. */
  base?: Values
}
export const MeasuredFromContext = createContext<MeasuredFrom>({ makePreview: () => undefined })
export const useMeasuredFrom = () => use(MeasuredFromContext)

export const idsNotIn = (all: Test[], list: Test[]) =>
  all.filter((test) => !list.includes(test)).map(({ id }) => id)
