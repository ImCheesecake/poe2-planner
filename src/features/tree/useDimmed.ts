import { search } from '@/domain/words'
import { usePage } from '@/stores/page'

/** Whether the search over your build and the tree leaves this out. Only while that search is in view. */
export function useDimmed(text?: string) {
  const typed = usePage((page) => (page.view === 'tree' ? page.find : ''))
  const matches = search(typed)
  return !!matches && !matches(text ?? '')
}
