import { useAnswer } from '@/build/answers'
import { useBuild, useChangeTests } from '@/build/build'
import { CAUTION, POINTS } from '@/domain/game'
import { makeTest, nodeTaken, swap, without } from '@/domain/tests'
import { whyStill } from '@/domain/tree-lines'
import { count } from '@/domain/words'
import type { TreeOption } from '@/engine/types'
import { DamageOf } from '@/features/options/list/DamageOf'
import { Measuring, OptionHeader, OptionList } from '@/features/options/list/OptionList'
import { NodeRow } from './NodeRow'

const nearestFirst = (a: TreeOption, b: TreeOption) =>
  a.points - b.points || a.name.localeCompare(b.name) || (a.option ?? 0) - (b.option ?? 0)

/** The ascendancy nodes you don't have, with every choice of the ones that give you one. */
export function AscendancyNodes() {
  const { me, tests, numbers } = useBuild()
  const changeTests = useChangeTests()
  const { data, error } = useAnswer('ascendancy', {})
  const used = numbers?.points.ascendancy ?? 0
  /** Another option on a node you are testing takes the place of the first one. */
  const take = ({ id, name, choice, option }: TreeOption) => {
    const next = makeTest({ name: choice ?? name, change: { kind: 'take', id, option } })
    changeTests(swap(tests, nodeTaken(tests, id), next))
  }
  const isTested = ({ id, option }: TreeOption) => {
    const test = nodeTaken(tests, id)
    return !!test && test.change.option === option
  }
  return (
    <OptionList>
      <OptionHeader
        title={me.ascendancy || 'Ascendancy'}
        note={`${used} of ${POINTS.ascendancy.most} ascendancy points used. Nearest first, and the numbers include the way there.`}
      />
      <DamageOf />
      <ul>
        {(data?.near ?? []).toSorted(nearestFirst).map((node) => (
          <li key={`${node.id} ${node.option ?? ''}`}>
            <NodeRow
              id={node.id}
              name={node.choice ? `${node.name}: ${node.choice}` : node.name}
              cost={count(node.points, 'point')}
              lines={node.text ?? []}
              worth={node}
              ifStill={whyStill(node.text ?? [])}
              note={CAUTION[node.name]}
              isTested={isTested(node)}
              onPick={() =>
                isTested(node) ? changeTests(without(tests, nodeTaken(tests, node.id))) : take(node)
              }
            />
          </li>
        ))}
      </ul>
      <Measuring>
        {error?.message ??
          (!data
            ? 'Measuring the ascendancy.'
            : !data.near.length && 'There is no ascendancy node left to take.')}
      </Measuring>
    </OptionList>
  )
}
