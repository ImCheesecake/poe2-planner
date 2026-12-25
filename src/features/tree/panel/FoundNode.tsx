import { CAUTION, POINTS } from '@/domain/game'
import { whyStill } from '@/domain/tree-lines'
import { count, sentences } from '@/domain/words'
import type { NodeWorth } from '@/engine/types'
import type { Near } from '../find-nodes'
import { nearestNotable, SOCKET } from '../model'
import { paysWith } from '../reach'
import { useTree } from '../tree-context'
import { useGoToNode } from '../useGoToNode'
import { useTestNode } from '../useTestNode'
import { NodeRow } from './NodeRow'

interface FoundNodeProps extends Near {
  worth?: NodeWorth
}
export function FoundNode({ node, points, worth }: FoundNodeProps) {
  const { state } = useTree()
  const testNode = useTestNode()
  const goTo = useGoToNode()
  const isSocket = node.type === SOCKET
  const { attributes = 0, unread = [] } = worth ?? {}
  return (
    <NodeRow
      id={node.id}
      name={isSocket ? `By ${nearestNotable(state!.model, node)}` : node.name}
      cost={count(points, POINTS[paysWith(state!.reach, node)].one)}
      lines={node.lines}
      worth={worth}
      ifStill={
        isSocket
          ? 'The way there moves no number. What a jewel gives comes with the jewel.'
          : whyStill(node.lines, unread)
      }
      note={sentences([
        CAUTION[node.name] && `${CAUTION[node.name]}.`,
        attributes > 0 &&
          `The +5 of ${count(attributes, 'attribute node')} on the way isn't counted.`,
        unread.length > 0 &&
          unread.length < node.lines.length &&
          `PoB2 doesn't count: "${unread.join(' ')}"`,
      ])}
      onPick={() => {
        testNode(node)
        goTo(node)
      }}
    />
  )
}
