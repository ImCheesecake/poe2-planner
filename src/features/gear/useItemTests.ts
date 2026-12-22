import { looseItemQuery } from '@/build/answers'
import { useBuild, useChangeTests } from '@/build/build'
import { isItem, itemIn, makeTest, type Test } from '@/domain/tests'
import { headOfItem } from '@/domain/words'
import { queryClient } from '@/engine/queries'
import type { Change } from '@/engine/types'
import { changePage, select, usePage, type ItemTab, type PastedItem } from '@/stores/page'
import { changeAllTests } from '@/stores/plans'

export type ItemChange = Omit<Extract<Change, { kind: 'item' }>, 'kind'>
interface About {
  name: string
  pasted?: string
  tab?: ItemTab
  /** The test it was, when it goes to another slot. */
  from?: Test
}

/** One item per slot. Your own item only counts as a test once one of its stats changes. */
export function useTestItem() {
  const { tests } = useBuild()
  const changeTests = useChangeTests()
  return (change: ItemChange, { name, pasted, tab, from }: About) => {
    const old = from ?? itemIn(tests, change.slot)
    const isGone = (test: Test) =>
      test === old ||
      (isItem(test) && test.change.slot === change.slot) ||
      (!!pasted && test.pasted === pasted)
    const isSame = !change.text && !change.off.length && !change.add.length
    const next = {
      ...makeTest({ name, pasted, change: { kind: 'item', ...change } }),
      ...(old && { id: old.id }),
    }
    const index = tests.findIndex(isGone)
    const others = tests.filter((test) => !isGone(test))
    changeTests(isSame ? others : others.toSpliced(index < 0 ? others.length : index, 0, next))
    select({ kind: 'item', slot: change.slot, tab })
  }
}

/** PoB2's longest unique has 2,952 characters, with every version of it. */
const LONGEST_ITEM = 5000
export const looksLikeItem = (text: string) => /^\s*(Item Class|Rarity): /.test(text)

/** A pasted item goes on at once: in the slot you have open when it fits there, or else where it does most. */
export function usePasteItem() {
  const build = useBuild()
  const testItem = useTestItem()
  return async (pasted: string) => {
    const text = pasted.replace(/\r/g, '').trim()
    if (text.length > LONGEST_ITEM) return changePage({ note: 'That is too long for one item.' })
    if (!build.numbers)
      return changePage({ note: 'PoB2 is still opening. Paste it again in a moment.' })
    changePage({ note: 'Reading the item.' })
    try {
      const item = await queryClient.fetchQuery(looseItemQuery(build, { text }))
      const { open, selection, pasted: known } = usePage.getState()
      const { id } = known.find((each) => each.text === text) ?? addPasted(text)
      changePage({ note: '' })
      if (open && open !== build.character.id) return
      const fits = item.choices.some(
        ({ slot }) => selection?.kind === 'item' && slot === selection.slot
      )
      const slot = fits && selection?.kind === 'item' ? selection.slot : item.slot
      if (headOfItem(text).isWhite) return select({ kind: 'item', slot, tab: 'rolls', base: text })
      testItem({ slot, text, off: [], add: [] }, { name: item.name, pasted: id })
    } catch (problem) {
      changePage({ note: (problem as Error).message })
    }
  }
}
function addPasted(text: string): PastedItem {
  const item = { id: crypto.randomUUID(), text }
  usePage.setState(({ pasted }) => ({ pasted: [item, ...pasted] }))
  return item
}

export function forgetItem(id: string) {
  changePage({ pasted: usePage.getState().pasted.filter((item) => item.id !== id) })
  changeAllTests((tests) => tests.filter((test) => !(isItem(test) && test.pasted === id)))
}
