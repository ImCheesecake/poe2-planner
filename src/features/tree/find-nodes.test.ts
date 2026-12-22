import { describe, expect, it } from 'vitest'
import type { TreeAnswer } from '@/engine/types'
import { nearestOf, nodesWith, SOCKETS } from './find-nodes'
import { KEYSTONE, NOTABLE, SMALL, SOCKET, standingsOf, treeModel } from './model'
import { reachOf } from './reach'

const node = (id: number, type: number, name: string, ...lines: string[]) =>
  [id, id * 100, 0, type, -1, name, lines, 0, -1] as TreeAnswer['nodes'][number]
const model = treeModel({
  art: [0, 0],
  icons: [],
  frames: [],
  nodes: [
    node(1, SMALL, 'Cast Speed', '3% increased Cast Speed'),
    node(2, NOTABLE, 'Practiced Signs', '8% increased Cast Speed'),
    node(3, SOCKET, 'Jewel Socket'),
    node(4, KEYSTONE, 'Swift Mind', '20% increased Cast Speed'),
  ],
  links: [
    [1, 2],
    [2, 3],
    [3, 4],
  ],
  taken: { 1: 0 },
})
const standings = standingsOf(model, { added: [], removed: [], colours: {} })
const reach = reachOf(model, standings, 'normal')
const found = (looking: Parameters<typeof nodesWith>[1]) => nodesWith(model, looking)!
const near = (looking: Parameters<typeof nodesWith>[1]) =>
  nearestOf(found(looking), standings, reach).map(({ node: { id }, points }) => [id, points])

describe('looking on the tree', () => {
  it('finds nothing without words or a theme', () => {
    expect(nodesWith(model, { find: '' })).toBeNull()
  })
  it('finds every node about a theme, and lists the large ones you miss by distance', () => {
    expect([...found({ find: '', theme: 'Cast speed' })].map(({ id }) => id)).toEqual([1, 2, 4])
    expect(near({ find: '', theme: 'Cast speed' })).toEqual([
      [2, 1],
      [4, 3],
    ])
  })
  it('finds jewel sockets', () => {
    expect(near({ find: '', theme: SOCKETS })).toEqual([[3, 2]])
  })
  it('finds typed words in names too', () => {
    expect(near({ find: 'practiced' })).toEqual([[2, 1]])
  })
})
