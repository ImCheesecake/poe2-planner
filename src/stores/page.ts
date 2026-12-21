import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { POINTS, type Spend } from '@/domain/game'
import { unpoint } from './pointed'
import { inTab } from './storage'

export type View = 'test' | 'tree'
/** On a narrow screen one of the two shows at a time. */
export type Half = 'build' | 'list'
/** The place you clicked: the list beside it shows what could go there. */
export type Selection =
  | { kind: 'supports'; skill: string; socket?: string }
  | { kind: 'skill'; instead: string }
  | { kind: 'extraSkill'; tested?: string }
  | { kind: 'item'; slot: string; tab?: 'others' | 'stats' }
export interface PastedItem {
  id: string
  text: string
}

interface Kept {
  open: string
  view: View
  /** The weapon set, or nothing for the one the character has out itself. */
  set?: number
  /** The highest tier of support to show. */
  tier: number
  lineage: boolean
  pasted: PastedItem[]
}
interface Page extends Kept {
  selection: Selection | null
  spend: Spend
  /** The number the lists are sorted by, or points. Without one, the first column. */
  sortBy?: string
  find: string
  /** About the last item you pasted. */
  note: string
  half: Half
  /** The title of the list that shows, for the switch to it. */
  listTitle: string
}

export const usePage = create<Page>()(
  persist(
    (): Page => ({
      open: '',
      view: 'test',
      tier: 3,
      lineage: false,
      pasted: [],
      selection: null,
      spend: 'normal',
      find: '',
      note: '',
      half: 'list',
      listTitle: '',
    }),
    {
      name: 'poe2-planner.page',
      storage: inTab,
      partialize: ({ open, view, set, tier, lineage, pasted }): Kept => ({
        open,
        view,
        set,
        tier,
        lineage,
        pasted,
      }),
    }
  )
)

/** Next to the tree only the list of an item you clicked takes the place of the nodes. */
export const isItemBesideTree = ({ view, selection }: Pick<Page, 'view' | 'selection'>) =>
  view === 'tree' && selection?.kind === 'item'

export function changePage(change: Partial<Page>) {
  unpoint()
  usePage.setState(change)
}
export const openCharacter = (id: string) =>
  changePage({ open: id, selection: null, set: undefined, spend: 'normal', find: '', note: '' })

/** Red points count with weapon set I out and green ones with set II, so the numbers follow. */
export function spend(next: Spend) {
  const { spend: before, set } = usePage.getState()
  changePage({
    spend: next,
    selection: null,
    set: POINTS[next].set ?? (POINTS[before].set ? undefined : set),
  })
}
export function wearSet(set: number) {
  const own = POINTS[usePage.getState().spend].set
  changePage({ set, ...(own && own !== set ? { spend: 'normal' as const } : {}) })
}
