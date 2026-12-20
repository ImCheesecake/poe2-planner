import { QueryClient, queryOptions } from '@tanstack/react-query'
import type { Character } from '@/stores/characters'
import { engineFor } from './engines'
import type { Question } from './pob'
import type { Operation } from './types'

/** The same question has the same answer, and PoB2 runs next to the page: no network, no second try. */
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: Infinity,
      gcTime: Infinity,
      retry: false,
      refetchOnWindowFocus: false,
      networkMode: 'always',
      structuralSharing: false,
    },
  },
})

export const pobQuery = <O extends Operation>(
  { id, version, code }: Pick<Character, 'id' | 'version' | 'code'>,
  question: Question & { op: O }
) =>
  queryOptions({
    queryKey: ['pob', id, version, question],
    queryFn: ({ signal }) => engineFor({ id: `${id} ${version}`, code }).ask<O>(question, signal),
  })
