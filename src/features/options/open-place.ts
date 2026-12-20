import { changePage, type Selection } from '@/stores/page'

export const OPTIONS_ID = 'options'
const isBeside = () => matchMedia('(width >= 1180px)').matches

/** Opens the list for what you clicked. On a narrow screen the list is further down, so the page scrolls there. */
export function openPlace(selection: Selection | null) {
  changePage({ selection })
  if (selection && !isBeside())
    requestAnimationFrame(() =>
      document.getElementById(OPTIONS_ID)?.scrollIntoView({ block: 'start' })
    )
}
