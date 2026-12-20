import { createContext, use, type RefObject } from 'react'
import { nodeOfSocket } from '@/domain/game'
import { nearestNotable, type Standings, type TreeModel, type TreeNode } from './model'
import type { Reach } from './reach'
import type { TreeMap } from './tree-map'

interface TreeState {
  model: TreeModel
  standings: Standings
  reach: Reach
  /** What the search found, or nothing when there is no search. */
  hits: Set<TreeNode> | null
}
interface TreeContextValue {
  /** Nothing until PoB2 gave the tree. */
  state: TreeState | null
  mapRef: RefObject<TreeMap | null>
}
export const TreeContext = createContext<TreeContextValue | null>(null)
export function useTree() {
  const tree = use(TreeContext)
  if (!tree) throw new Error('There is no tree around this component.')
  return tree
}

/** Jewel sockets are called after the notable next to them. */
export function useSocketName() {
  const { state } = useTree()
  return (slot: string) => {
    const socket = state?.model.nodes.get(nodeOfSocket(slot))
    return state && socket ? nearestNotable(state.model, socket) : ''
  }
}
