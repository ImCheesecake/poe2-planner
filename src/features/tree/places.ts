import { zoomIdentity, type ZoomTransform } from 'd3-zoom'
import { widthOf } from './look'
import { isHeld, standingOf, type Standings, type TreeModel, type TreeNode } from './model'

interface Map {
  model: TreeModel
  standings: Standings
}

/** The node at a place on the screen. */
export function nodeAt({ model, standings }: Map, transform: ZoomTransform, x: number, y: number) {
  let best: TreeNode | undefined
  let nearest = Infinity
  for (const node of model.nodes.values()) {
    if (!node.isReal) continue
    const isOwn = isHeld(standingOf(standings, node))
    const distance =
      Math.hypot(transform.applyX(node.x) - x, transform.applyY(node.y) - y) - (isOwn ? 4 : 0)
    const size = widthOf(node, isOwn, transform.k)
    if (distance < Math.max(size / 2, 9) && distance <= nearest) {
      nearest = distance
      best = node
    }
  }
  return best
}

/** How much of the tree you see at least, in its own measure: with few nodes, also those around them. */
const LEAST = 4500

export type Fit = 'mine' | 'all' | 'ascendancy'
/** The place from where you see all of these nodes, above the buttons. */
export function transformToFit(
  { model, standings }: Map,
  fit: Fit,
  { width, height }: { width: number; height: number }
) {
  const nodes = [...model.nodes.values()].filter((node) => {
    if (fit === 'all') return true
    if (fit === 'ascendancy') return node.isAscendancy
    return !node.isAscendancy && isHeld(standingOf(standings, node))
  })
  const isNarrow = width < 560
  const pad = fit === 'mine' ? 450 : 200
  const bottom = fit === 'ascendancy' ? (isNarrow ? 164 : 56) : 0
  const spanOf = (values: number[]) => {
    const [low, high] = [Math.min(...values), Math.max(...values)]
    return {
      middle: (low + high) / 2,
      size: Math.max(high - low + 2 * pad, fit === 'mine' ? LEAST : 0),
    }
  }
  const across = spanOf(nodes.map(({ x }) => x))
  const down = spanOf(nodes.map(({ y }) => y))
  const scale = Math.min(width / across.size, (height - bottom) / down.size)
  return zoomIdentity
    .translate(width / 2, (height - bottom) / 2)
    .scale(scale)
    .translate(-across.middle, -down.middle)
}
