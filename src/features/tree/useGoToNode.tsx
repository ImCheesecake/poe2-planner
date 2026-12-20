import { point, unpoint } from '@/stores/pointed'
import type { TreeNode } from './model'
import { NodeCard } from './NodeCard'
import { useTree } from './tree-context'

/** Moves the tree to a node, and opens its card when asked to. */
export function useGoToNode() {
  const { mapRef } = useTree()
  return (node: TreeNode, isRead = false) => {
    unpoint()
    mapRef.current?.goTo(node)
    if (isRead && mapRef.current)
      point({
        anchor: mapRef.current.anchorOf(node),
        side: 'right',
        node: node.id,
        card: <NodeCard key={node.id} id={node.id} />,
      })
  }
}
