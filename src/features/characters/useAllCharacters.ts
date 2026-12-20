import { queryOptions, useQuery } from '@tanstack/react-query'
import { useEffect } from 'react'
import { useCharacters, type Character } from '@/stores/characters'
import { followVersion } from '@/stores/plans'

/** characters.json lists characters that everyone gets who opens the page. It can change while the page is open. */
const comesWithPage = queryOptions({
  queryKey: ['characters.json'],
  queryFn: async ({ signal }): Promise<Character[]> => {
    const response = await fetch(`${import.meta.env.BASE_URL}characters.json`, { signal })
    return response.ok ? response.json() : []
  },
  refetchOnWindowFocus: 'always',
  structuralSharing: true,
})

export function useAllCharacters() {
  const { data: own = [], isPending } = useQuery(comesWithPage)
  const added = useCharacters((state) => state.added)
  useEffect(() => {
    for (const { id, version } of own) followVersion(id, version)
  }, [own])
  return { characters: [...own, ...added], added, isPending }
}
