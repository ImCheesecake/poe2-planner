import { changePage, type Selection } from '@/stores/page'

export const OPTIONS_ID = 'options'
const isBeside = () => matchMedia('(width >= 1100px)').matches

/** Opens the list for what you picked. On a narrow screen it takes the place of your build, so the page scrolls there. */
export function openPlace(selection: Selection | null) {
  changePage({ selection, ...(selection && { half: 'list' as const }) })
  if (selection && !isBeside())
    requestAnimationFrame(() =>
      document.getElementById(OPTIONS_ID)?.scrollIntoView({ block: 'start' })
    )
}
