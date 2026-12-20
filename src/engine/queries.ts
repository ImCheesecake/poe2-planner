import { QueryClient, queryOptions } from '@tanstack/react-query'
import type { Character } from '@/stores/characters'
import { engineFor } from './engines'
import type { Question } from './pob'
import type { Operation } from './types'
import type { Opens } from './worker'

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

type Opened = Pick<Character, 'id' | 'version'> & Opens

/** Only what PoB2 opens goes to it, not the rest of the character. */
const opensOf = (character: Opened): Opens =>
  'code' in character
    ? { code: character.code }
    : {
        imported: character.imported,
        options: character.options,
        main: character.main,
        metric: character.metric,
      }

export const pobQuery = <O extends Operation>(character: Opened, question: Question & { op: O }) =>
  queryOptions({
    queryKey: ['pob', character.id, character.version, question],
    queryFn: ({ signal }) =>
      engineFor(`${character.id} ${character.version}`, opensOf(character)).ask<O>(
        question,
        signal
      ),
  })
