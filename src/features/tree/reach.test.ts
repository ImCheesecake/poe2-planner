import { describe, expect, it } from 'vitest'
import type { TreeAnswer } from '@/engine/types'
import { CLASS_START, KEYSTONE, NOTABLE, SMALL, SOCKET, standingsOf, treeModel } from './model'
import { paysWith, pointsTo, reachOf, wayTo } from './reach'

/**
 * start - small - notable - keystone
 *   \
 *    red - after red
 */
const answer: TreeAnswer = {
  art: [0, 0],
  icons: [],
  frames: [],
  nodes: [
    [1, 0, 0, SMALL, 0, 'Start', [], 0, -1],
    [2, 100, 0, SMALL, 0, 'Small', [], 0, -1],
    [3, 200, 0, NOTABLE, 0, 'Notable', [], 0, -1],
    [4, 300, 0, KEYSTONE, 0, 'Keystone', [], 0, -1],
    [5, 0, 100, SMALL, 0, 'Red', [], 0, -1],
    [6, 0, 200, SMALL, 0, 'After red', [], 0, -1],
    [7, 500, 500, SMALL, 0, 'Ascendant', [], 1, -1],
    [8, 600, 500, NOTABLE, 0, 'Ascendant notable', [], 1, -1],
    [9, 300, 100, SOCKET, 0, 'Socket', [], 0, -1],
  ],
  links: [
    [1, 2],
    [2, 3],
    [3, 4],
    [3, 9],
    [1, 5],
    [5, 6],
    [7, 8],
  ],
  taken: { 1: 0, 5: 1, 7: 0 },
}
const model = treeModel(answer)
const standings = standingsOf(model, { added: [], removed: [], colours: {} })
const node = (id: number) => model.nodes.get(id)!

describe('reachOf', () => {
  it('counts the points to a free node', () => {
    const reach = reachOf(model, standings, 'normal')
    expect(pointsTo(reach, node(3))).toBe(2)
    expect(wayTo(reach, node(3)).map((step) => step.node.id)).toEqual([3, 2])
  })
  it('begins at the start of the class when no node is taken', () => {
    const nodes = answer.nodes.map((entry) =>
      entry[0] === 1 ? ([1, 0, 0, CLASS_START, ...entry.slice(4)] as typeof entry) : entry
    )
    const fresh = treeModel({ ...answer, nodes, taken: { 1: 0 } })
    const reach = reachOf(
      fresh,
      standingsOf(fresh, { added: [], removed: [], colours: {} }),
      'normal'
    )
    expect(pointsTo(reach, fresh.nodes.get(3)!)).toBe(2)
  })
  it("doesn't let normal points continue from a red node", () => {
    expect(pointsTo(reachOf(model, standings, 'normal'), node(6))).toBeUndefined()
  })
  it('lets red points continue from a red node', () => {
    expect(pointsTo(reachOf(model, standings, 'red'), node(6))).toBe(1)
  })
  it("doesn't let green points continue from a red node", () => {
    expect(pointsTo(reachOf(model, standings, 'green'), node(6))).toBeUndefined()
  })
  it('takes keystones and sockets with normal points, also when red ones are spent', () => {
    const reach = reachOf(model, standings, 'red')
    expect(pointsTo(reach, node(4))).toBe(3)
    expect(paysWith(reach, node(4))).toBe('normal')
    expect(pointsTo(reach, node(9))).toBe(3)
    expect(paysWith(reach, node(9))).toBe('normal')
    expect(paysWith(reach, node(3))).toBe('red')
  })
  it('walks the ascendancy apart from the tree', () => {
    const reach = reachOf(model, standings, 'normal')
    expect(pointsTo(reach, node(8))).toBe(1)
    expect(paysWith(reach, node(8))).toBe('ascendancy')
  })
  it('walks on from planned nodes', () => {
    const planned = standingsOf(model, { added: [2], removed: [], colours: {} })
    expect(pointsTo(reachOf(model, planned, 'normal'), node(4))).toBe(2)
  })
})
