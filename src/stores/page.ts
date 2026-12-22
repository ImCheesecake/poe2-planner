import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { isJewel, POINTS, type Spend } from '@/domain/game'
import { unpoint } from './pointed'
import { inTab } from './storage'

export type View = 'gear' | 'skills' | 'tree'
/** On a phone one of the two shows at a time. */
export type Half = 'sheet' | 'work'
export type ItemTab = 'rolls' | 'stats' | 'others'
/** The place you clicked: the list beside it shows what could go there. base is a blank item you look at to roll on. */
export type Selection =
  | { kind: 'supports'; skill: string; socket?: string }
  | { kind: 'skill'; instead: string }
  | { kind: 'extraSkill'; tested?: string }
  | { kind: 'item'; slot: string; tab?: ItemTab; base?: string }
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
  /** What was open in the other views. */
  left: Partial<Record<View, Selection | null>>
  spend: Spend
  /** The number the lists are sorted by, or points. Without one, the first column. */
  sortBy?: string
  /** What you look for on the tree: words, or the name of a theme. */
  find: string
  theme?: string
  /** About the last item you pasted. */
  note: string
  half: Half
}

export const usePage = create<Page>()(
  persist(
    (): Page => ({
      open: '',
      view: 'gear',
      tier: 3,
      lineage: false,
      pasted: [],
      selection: null,
      left: {},
      spend: 'normal',
      find: '',
      note: '',
      half: 'work',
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
      // Skills and items were one view.
      version: 1,
      migrate: (saved) => {
        const kept = saved as Omit<Kept, 'view'> & { view: string }
        return { ...kept, view: kept.view === 'tree' ? 'tree' : 'gear' } as Page
      },
    }
  )
)

export function changePage(change: Partial<Page>) {
  unpoint()
  usePage.setState(change)
}
/** Another view opens as you left it. */
export function openView(next: View) {
  const { view, selection, left } = usePage.getState()
  if (next === view) return changePage({ selection: null })
  changePage({ view: next, selection: left[next] ?? null, left: { ...left, [view]: selection } })
}
/** A jewel socket on the tree can stay beside the tree. */
const viewOf = (selection: Selection, view: View): View => {
  if (selection.kind !== 'item') return 'skills'
  return view === 'tree' && isJewel(selection.slot) ? 'tree' : 'gear'
}
/** Opens what could go in a place, in the view it belongs to. */
export function select(selection: Selection) {
  const view = viewOf(selection, usePage.getState().view)
  if (view !== usePage.getState().view) openView(view)
  changePage({ selection, half: 'work' })
}
export const openCharacter = (id: string) =>
  changePage({
    open: id,
    selection: null,
    left: {},
    set: undefined,
    spend: 'normal',
    find: '',
    theme: undefined,
    note: '',
  })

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
