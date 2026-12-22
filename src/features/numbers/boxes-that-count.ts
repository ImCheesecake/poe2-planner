import { useQuery } from '@tanstack/react-query'
import { useBuild } from '@/build/build'
import { changesOf } from '@/build/questions'
import { pobQuery } from '@/engine/queries'

/** The boxes of the character's PoB2 settings that move a number you picked. The others would be switches that do nothing. */
export function useBoxesThatCount(): Set<string> {
  const { character, setup, tests, picked, extra, numbers } = useBuild()
  const { data } = useQuery({
    ...pobQuery(character, { op: 'boxes', ...setup, changes: changesOf(tests) }),
    enabled: !!numbers?.ticked.length,
    placeholderData: (old, query) => (query?.queryKey[1] === character.id ? old : undefined),
  })
  const shown = new Set([...picked, ...extra])
  const counting = data?.boxes.filter(({ ids }) => ids.some((id) => shown.has(id))) ?? []
  return new Set(counting.map(({ name }) => name))
}
