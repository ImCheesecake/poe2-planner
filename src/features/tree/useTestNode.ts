import { useAnswer } from '@/build/answers'
import { useBuild, useChangeTests } from '@/build/build'
import { colourOf, socketOfNode } from '@/domain/game'
import { makeTest, without, type Test } from '@/domain/tests'
import type { TreeOption } from '@/engine/types'
import { changePage, usePage } from '@/stores/page'
import { indexOfChange, isHeld, nearestNotable, SOCKET, standingOf, type TreeNode } from './model'
import { paysWith, pointsTo } from './reach'
import { useTree } from './tree-context'

/** Whether a click on a node does something: take it, give it back or undo. */
export function useCanTest() {
  const { state } = useTree()
  return (node: TreeNode) => {
    if (!state) return false
    const standing = standingOf(state.standings, node)
    return standing.kind !== 'free' || !!pointsTo(state.reach, node)
  }
}

/** A click on a node: tests it, gives it back, or stops the test it belongs to. */
export function useTestNode() {
  const { state } = useTree()
  const { tests, numbers, isCurrent } = useBuild()
  const changeTests = useChangeTests()
  const canTest = useCanTest()
  const spend = usePage((page) => page.spend)
  const choices = useAnswer('ascendancy', {}, { enabled: spend === 'ascendancy' }).data?.near

  const testWith = (node: TreeNode) => {
    const isAbout = ({ change }: Test) => 'id' in change && change.id === node.id
    const own = tests.find(isAbout)
    if (own || !isCurrent || !state) return own
    return tests[indexOfChange(numbers?.changes ?? [], node, standingOf(state.standings, node))]
  }
  /** A node with a choice starts on its first option. The list shows the others. */
  const takeNode = (node: TreeNode, first?: TreeOption) => {
    const name =
      node.type === SOCKET ? `Jewel socket by ${nearestNotable(state!.model, node)}` : node.name
    const colour = colourOf(paysWith(state!.reach, node))
    return makeTest({
      name: first?.choice ?? name,
      change: { kind: 'take', id: node.id, colour, option: first?.option },
    })
  }

  return (node: TreeNode) => {
    if (!state || !canTest(node)) return
    const old = testWith(node)
    if (old) {
      changeTests(without(tests, old))
      changePage({ selection: null })
    } else if (isHeld(standingOf(state.standings, node))) {
      changeTests([
        ...tests,
        makeTest({ name: node.name, change: { kind: 'refund', id: node.id } }),
      ])
    } else {
      const first = choices?.find(({ id, option }) => id === node.id && option)
      changeTests([...tests, takeNode(node, first)])
      if (node.type === SOCKET)
        changePage({ selection: { kind: 'item', slot: socketOfNode(node.id) } })
      else if (node.isAscendancy) changePage({ spend: 'ascendancy', selection: null })
    }
  }
}
