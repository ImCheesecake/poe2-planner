import { useBuild } from '@/build/build'
import { subtract } from '@/domain/numbers'
import { isTake } from '@/domain/tests'
import { nearestNotable } from '@/features/tree/model'
import { NodeCard } from '@/features/tree/NodeCard'
import { NodeIcon } from '@/features/tree/NodeIcon'
import { socketsWithin } from '@/features/tree/reach'
import { useTree } from '@/features/tree/tree-context'
import { useGoToNode } from '@/features/tree/useGoToNode'
import { useTestNode } from '@/features/tree/useTestNode'
import { usePage } from '@/stores/page'
import { OptionGroup } from '../list/OptionGroup'
import { OptionRow } from '../list/OptionRow'
import { REACH } from './useNearNodes'

/** What you test with the points the list is about. A click stops it. */
export function TestedNodes() {
  const { tests, numbers, names, isCurrent } = useBuild()
  const { state } = useTree()
  const spend = usePage((page) => page.spend)
  const testNode = useTestNode()
  const spendOf = (id: number, colour?: string) =>
    colour ?? (state?.model.nodes.get(id)?.isAscendancy ? 'ascendancy' : 'normal')
  const rows = tests.flatMap((test, index) => {
    if (!isTake(test)) return []
    const { id, colour } = test.change
    if (spendOf(id, colour) !== spend) return []
    const measured = isCurrent ? numbers?.changes[index] : undefined
    const node = state?.model.nodes.get(id)
    return [
      <OptionRow
        key={test.id}
        name={test.name}
        picture={<NodeIcon id={id} className="size-7" />}
        points={measured?.points}
        moves={{
          diff:
            measured?.without &&
            numbers &&
            subtract(numbers.after, measured.without, names.isNever),
        }}
        state="tested"
        side="Testing"
        node={id}
        card={<NodeCard key={id} id={id} />}
        onPick={node && (() => testNode(node))}
      />,
    ]
  })
  return <OptionGroup title="You are testing">{rows}</OptionGroup>
}

/** Jewel sockets within reach. A click takes the way there and opens what a jewel could give. */
export function SocketsNear() {
  const { state } = useTree()
  const testNode = useTestNode()
  const goTo = useGoToNode()
  if (!state) return null
  const { model, standings, reach } = state
  return (
    <OptionGroup title="Jewel sockets">
      {socketsWithin(model, standings, reach, REACH).map(({ node, points }) => (
        <OptionRow
          key={node.id}
          name="Jewel socket"
          text={`By ${nearestNotable(model, node)}`}
          points={points}
          picture={
            <span aria-hidden className="text-muted-foreground">
              ◇
            </span>
          }
          node={node.id}
          card={<NodeCard key={node.id} id={node.id} />}
          onPick={() => {
            testNode(node)
            goTo(node)
          }}
        />
      ))}
    </OptionGroup>
  )
}
