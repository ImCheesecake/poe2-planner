import { useMemo } from 'react'
import { useBuild } from '@/build/build'
import { themesOf, type Theme } from '@/domain/themes'
import { isHeld, isLargeNode, standingOf } from '../model'
import { useTree } from '../tree-context'

export interface CountedTheme extends Theme {
  /** Notables and keystones about it you don't have. */
  free: number
}
/** What the notables and keystones of this tree are about, with how many you don't have. */
export function useThemes(): CountedTheme[] {
  const { me, numbers } = useBuild()
  const { state } = useTree()
  return useMemo(() => {
    if (!state || !numbers) return []
    const free = [...state.model.nodes.values()].filter(
      (node) => isLargeNode(node) && !isHeld(standingOf(state.standings, node))
    )
    return themesOf({ skills: me.skills, values: numbers.now }).flatMap((theme) => {
      const about = free.filter(({ lines }) => lines.some(theme.matches))
      return about.length ? [Object.assign(theme, { free: about.length })] : []
    })
  }, [state, me, numbers])
}
