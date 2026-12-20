import { useBuild, useChangeTests } from '@/build/build'
import { makeTest, nodeTaken, swap, without } from '@/domain/tests'
import { colourOf } from '@/domain/game'
import type { TreeOption } from '@/engine/types'
import { NodeCard } from '@/features/tree/NodeCard'
import { NodeIcon } from '@/features/tree/NodeIcon'
import { useTree } from '@/features/tree/tree-context'
import { usePage } from '@/stores/page'
import { MeasuredWith } from '../list/MeasuredWith'
import { OptionRow } from '../list/OptionRow'

interface NodeRowProps {
  node: TreeOption
  name: string
  text: string
  isDimmed: boolean
}
/** Another option on a node you are testing takes the place of the first one. */
export function NodeRow({ node, name, text, isDimmed }: NodeRowProps) {
  const { tests } = useBuild()
  const { mapRef, state } = useTree()
  const changeTests = useChangeTests()
  const spend = usePage((page) => page.spend)
  const had = nodeTaken(tests, node.id)
  const take = () => {
    const colour = colourOf(spend)
    const next = makeTest({
      name: node.choice ?? node.name,
      change: { kind: 'take', id: node.id, colour, option: node.option },
    })
    changeTests(swap(tests, had, next))
    const onTree = state?.model.nodes.get(node.id)
    if (spend !== 'ascendancy' && onTree) mapRef.current?.goTo(onTree)
  }
  return (
    <MeasuredWith tests={without(tests, had)}>
      <OptionRow
        name={name}
        text={text}
        points={node.points}
        diff={node.diff}
        picture={<NodeIcon id={node.id} className="size-7" />}
        isDimmed={isDimmed}
        node={node.id}
        card={<NodeCard key={node.id} id={node.id} />}
        onPick={take}
      />
    </MeasuredWith>
  )
}
