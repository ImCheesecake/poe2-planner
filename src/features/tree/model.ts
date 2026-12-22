import { type Rect, treeIcon } from '@/domain/pictures'
import type { Measurement, PointColour, TreeAnswer } from '@/engine/types'

export const SMALL = 0
export const NOTABLE = 1
export const KEYSTONE = 2
export const SOCKET = 3
/** Higher types are the start of a class or ascendancy. Those are only the end of a line. */
const isRealNode = (type: number) => type <= SOCKET
export const CLASS_START = 5

/** A node with a name of its own: a notable or a keystone. */
export const isLargeNode = ({ type, isAscendancy }: TreeNode) =>
  !isAscendancy && (type === NOTABLE || type === KEYSTONE)

export interface TreeNode {
  id: number
  x: number
  y: number
  type: number
  icon: number
  name: string
  lines: string[]
  isAscendancy: boolean
  isReal: boolean
  frames: number
  /** The weapon set it counts with when the character has it, 0 for both. */
  own?: number
}
export interface Arc {
  x: number
  y: number
  radius: number
  start: number
  end: number
  isBackwards: boolean
}
export interface TreeLink {
  from: TreeNode
  to: TreeNode
  arc?: Arc
  isDrawn: boolean
}
interface Neighbour {
  node: TreeNode
  link: TreeLink
}
export interface TreeModel {
  nodes: Map<number, TreeNode>
  links: TreeLink[]
  neighbours: Map<TreeNode, Neighbour[]>
  icons: (Rect | undefined)[]
  frames: TreeAnswer['frames']
  art: TreeAnswer['art']
}

type Line = TreeAnswer['links'][number]
function centreOf(from: TreeNode, to: TreeNode, [, , radius = 0, x, y]: Line) {
  if (x !== undefined && y !== undefined)
    return { x, y, radius: Math.hypot(from.x - x, from.y - y) }
  const dx = to.x - from.x
  const dy = to.y - from.y
  const length = Math.hypot(dx, dy)
  const size = Math.abs(radius)
  if (!size || length >= 2 * size) return null
  const height = Math.sqrt(size ** 2 - length ** 2 / 4) * Math.sign(radius)
  return {
    x: from.x + dx / 2 + (height * dy) / length,
    y: from.y + dy / 2 - (height * dx) / length,
    radius: size,
  }
}
function arcOf(from: TreeNode, to: TreeNode, line: Line): Arc | undefined {
  const centre = centreOf(from, to, line)
  if (!centre) return undefined
  const start = Math.atan2(from.y - centre.y, from.x - centre.x)
  const end = Math.atan2(to.y - centre.y, to.x - centre.x)
  const turn = 2 * Math.PI
  const shortest = ((((end - start) % turn) + 1.5 * turn) % turn) - Math.PI
  return { ...centre, start, end, isBackwards: shortest < 0 }
}

export function treeModel(answer: TreeAnswer): TreeModel {
  const nodes = new Map(
    answer.nodes.map(
      ([id, x, y, type, icon, name, lines, ascendancy, frames]): [number, TreeNode] => [
        id,
        {
          id,
          x,
          y,
          type,
          icon,
          name,
          lines,
          isAscendancy: !!ascendancy,
          isReal: isRealNode(type),
          frames,
          own: answer.taken[id],
        },
      ]
    )
  )
  const links = answer.links.flatMap((line): TreeLink[] => {
    const from = nodes.get(line[0])
    const to = nodes.get(line[1])
    if (!from || !to) return []
    const isDrawn = from.type < CLASS_START && to.type < CLASS_START
    return [{ from, to, arc: arcOf(from, to, line), isDrawn }]
  })
  const neighbours = new Map<TreeNode, Neighbour[]>()
  const connect = (node: TreeNode, neighbour: Neighbour) =>
    neighbours.set(node, [...(neighbours.get(node) ?? []), neighbour])
  for (const link of links) {
    connect(link.from, { node: link.to, link })
    connect(link.to, { node: link.from, link })
  }
  const { frames, art } = answer
  return { nodes, links, neighbours, icons: answer.icons.map(treeIcon), frames, art }
}

/** Sockets have no name of their own, so they are called after the closest notable. */
export function nearestNotable({ nodes }: TreeModel, socket: TreeNode) {
  let best: TreeNode | undefined
  let nearest = Infinity
  for (const node of nodes.values()) {
    if (node.type !== NOTABLE || node.isAscendancy) continue
    const distance = Math.round(Math.hypot(node.x - socket.x, node.y - socket.y))
    if (distance < nearest || (distance === nearest && best && node.id < best.id)) {
      nearest = distance
      best = node
    }
  }
  return best?.name ?? ''
}

/** How a node or a line stands with what you test. */
export interface Standing {
  kind: 'free' | 'taken' | 'planned' | 'given back'
  set: number
}
const FREE: Standing = { kind: 'free', set: 0 }
export type Standings = Map<TreeNode, Standing>
export const isHeld = ({ kind }: Standing) => kind === 'taken' || kind === 'planned'

const SETS: Record<PointColour, number> = { red: 1, green: 2, blue: 3 }
export const setOfColour = (colour?: PointColour) => (colour ? SETS[colour] : 0)

export interface TreeChanges {
  added: number[]
  removed: number[]
  colours: Record<string, number>
}
export function standingsOf({ nodes }: TreeModel, changes: TreeChanges): Standings {
  const added = new Set(changes.added)
  const removed = new Set(changes.removed)
  return new Map(
    [...nodes.values()].map((node): [TreeNode, Standing] => {
      if (added.has(node.id)) return [node, { kind: 'planned', set: changes.colours[node.id] ?? 0 }]
      if (removed.has(node.id)) return [node, { kind: 'given back', set: 0 }]
      return [node, node.own === undefined ? FREE : { kind: 'taken', set: node.own }]
    })
  )
}
export const standingOf = (standings: Standings, node: TreeNode) => standings.get(node) ?? FREE

export function standingOfLink(standings: Standings, { from, to }: TreeLink): Standing {
  const [a, b] = [standingOf(standings, from), standingOf(standings, to)]
  if (isHeld(a) && isHeld(b)) {
    const isPlanned = a.kind === 'planned' || b.kind === 'planned'
    return isPlanned
      ? { kind: 'planned', set: a.set || b.set }
      : { kind: 'taken', set: b.set || a.set }
  }
  const wasTaken = from.own !== undefined && to.own !== undefined
  return wasTaken ? { kind: 'given back', set: 0 } : FREE
}

/** The test that has this node in it, by what PoB2 says each one took and gave back. */
export const indexOfChange = (changes: Measurement[], { id }: TreeNode, standing: Standing) =>
  changes.findIndex(({ added, removed }) =>
    (standing.kind === 'given back' ? removed : added)?.includes(id)
  )
