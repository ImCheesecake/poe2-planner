import { createContext, use } from 'react'
import type { Diff } from '@/domain/stats'
import type { Test } from '@/domain/tests'
import type { Preview } from '@/stores/pointed'
import type { ListLook } from './columns'

/** How the rows of a list look. */
export const ListLookContext = createContext<ListLook>('plain')
export const useListLook = () => use(ListLookContext)

/** What a row would do to the table, from the tests the list is measured with. */
export type MakePreview = (name: string, diff?: Diff) => Preview | undefined
export const PreviewContext = createContext<MakePreview>(() => undefined)
export const usePreview = () => use(PreviewContext)

export const idsNotIn = (all: Test[], list: Test[]) =>
  all.filter((test) => !list.includes(test)).map(({ id }) => id)
