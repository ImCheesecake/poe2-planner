import { changePage, select, type Selection } from '@/stores/page'

export const OPTIONS_ID = 'options'
const isBeside = () => matchMedia('(width >= 1500px)').matches

/** Opens the list for what you picked. Below your gear or skills on a narrower screen, so the page scrolls there. */
export function openPlace(selection: Selection | null) {
  if (!selection) return changePage({ selection })
  select(selection)
  if (!isBeside())
    requestAnimationFrame(() =>
      document.getElementById(OPTIONS_ID)?.scrollIntoView({ block: 'start' })
    )
}
