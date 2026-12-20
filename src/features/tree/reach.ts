import { colourOf, type Spend } from '@/domain/game'
import {
  isHeld,
  NOTABLE,
  setOfColour,
  SOCKET,
  standingOf,
  type Standings,
  type TreeLink,
  type TreeModel,
  type TreeNode,
} from './model'

interface Step {
  points: number
  before?: TreeNode
  link?: TreeLink
}
type Walk = Map<TreeNode, Step>
/** How to get to every free node. */
export interface Reach {
  walkTo: (node: TreeNode) => Walk
  spend: Spend
}

const isNormal = (node: TreeNode) => node.isReal && !node.isAscendancy
/** Red and green points can't take keystones and sockets. */
const takesColour = (node: TreeNode) => isNormal(node) && node.type <= NOTABLE

export function reachOf(model: TreeModel, standings: Standings, spend: Spend): Reach {
  const walk = (
    startsAt: (node: TreeNode, set: number) => boolean,
    isOpen: (node: TreeNode) => boolean
  ) => {
    const queue = [...model.nodes.values()].filter((node) => {
      const standing = standingOf(standings, node)
      return isHeld(standing) && startsAt(node, standing.set)
    })
    const steps: Walk = new Map(queue.map((node) => [node, { points: 0 }]))
    for (const before of queue) {
      const points = (steps.get(before)?.points ?? 0) + 1
      for (const { node, link } of model.neighbours.get(before) ?? []) {
        if (steps.has(node) || isHeld(standingOf(standings, node)) || !isOpen(node)) continue
        steps.set(node, { points, before, link })
        queue.push(node)
      }
    }
    return steps
  }
  const set = setOfColour(colourOf(spend))
  // Normal points can't continue from a red or green node.
  const normal = walk((node, own) => isNormal(node) && !own, isNormal)
  const coloured = set
    ? walk((node, own) => isNormal(node) && (!own || own === set), takesColour)
    : normal
  const ascendancy = walk(
    (node) => node.isAscendancy,
    (node) => node.isAscendancy && node.isReal
  )
  return {
    spend,
    walkTo: (node) => (node.isAscendancy ? ascendancy : takesColour(node) ? coloured : normal),
  }
}

/** Points to a free node, or nothing when there is no way. */
export const pointsTo = (reach: Reach, node: TreeNode) =>
  reach.walkTo(node).get(node)?.points || undefined

export function wayTo(reach: Reach, node: TreeNode) {
  const walk = reach.walkTo(node)
  const way: { node: TreeNode; link: TreeLink }[] = []
  let at = node
  for (let step = walk.get(at); step?.before && step.link; step = walk.get(at)) {
    way.push({ node: at, link: step.link })
    at = step.before
  }
  return way
}

/** What a click on this node spends. */
export function paysWith({ spend }: Pick<Reach, 'spend'>, node: TreeNode): Spend {
  if (node.isAscendancy) return 'ascendancy'
  return takesColour(node) && spend !== 'ascendancy' ? spend : 'normal'
}

export function socketsWithin(model: TreeModel, standings: Standings, reach: Reach, most: number) {
  return [...model.nodes.values()]
    .filter((node) => node.type === SOCKET && !node.isAscendancy)
    .filter((node) => !isHeld(standingOf(standings, node)))
    .flatMap((node) => {
      const points = pointsTo(reach, node)
      return points && points <= most ? [{ node, points }] : []
    })
    .toSorted((a, b) => a.points - b.points)
}
