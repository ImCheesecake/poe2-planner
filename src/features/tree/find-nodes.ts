import { themeOfLine } from '@/domain/themes'
import { search } from '@/domain/words'
import {
  isHeld,
  isLargeNode,
  SOCKET,
  standingOf,
  type Standings,
  type TreeModel,
  type TreeNode,
} from './model'
import { pointsTo, type Reach } from './reach'

/** What you look for: words you typed, or a theme. */
export interface Looking {
  find: string
  theme?: string
}
/** Jewel sockets hold what no node says, so they are something to look for of their own. */
export const SOCKETS = 'Jewel sockets'

/** Whether a line of a node is what you look for, or nothing when you don't look. */
export function lineMatches({ find, theme }: Looking) {
  if (theme) return (line: string) => themeOfLine(line) === theme
  return search(find)
}

/** Every node that has it, yours too. */
export function nodesWith(model: TreeModel, looking: Looking) {
  const matches = lineMatches(looking)
  if (!matches) return null
  const isHit = (node: TreeNode) =>
    looking.theme === SOCKETS
      ? node.type === SOCKET
      : node.lines.some(matches) || (!looking.theme && matches(node.name))
  return new Set([...model.nodes.values()].filter((node) => node.isReal && isHit(node)))
}

export interface Near {
  node: TreeNode
  points: number
}
/** The notables, keystones and sockets among them you don't have and can get to, nearest first. */
export const nearestOf = (hits: Set<TreeNode>, standings: Standings, reach: Reach): Near[] =>
  [...hits]
    .filter((node) => isLargeNode(node) || (node.type === SOCKET && !node.isAscendancy))
    .filter((node) => !isHeld(standingOf(standings, node)))
    .flatMap((node) => {
      const points = pointsTo(reach, node)
      return points ? [{ node, points }] : []
    })
    .toSorted((a, b) => a.points - b.points || a.node.name.localeCompare(b.node.name))
