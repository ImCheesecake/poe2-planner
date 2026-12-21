import { useEffect, useState } from 'react'
import { useAnswer } from '@/build/answers'
import { useBuild } from '@/build/build'
import { colourOf, POINTS, romanOf } from '@/domain/game'
import { sayMoves } from '@/domain/moves'
import type { Names } from '@/domain/names'
import { count } from '@/domain/words'
import type { NodeWorth } from '@/engine/types'
import { TextCard } from '@/features/card/Card'
import { tokenOf } from './look'
import { isHeld, nearestNotable, SMALL, SOCKET, standingOf, type Standing } from './model'
import { paysWith, pointsTo } from './reach'
import { useTree } from './tree-context'

const REST = 90
/** Only true once the mouse rests on it, so PoB2 isn't asked about every node you cross. */
function useRested() {
  const [isRested, setRested] = useState(false)
  useEffect(() => {
    const timer = setTimeout(() => setRested(true), REST)
    return () => clearTimeout(timer)
  }, [])
  return isRested
}

function sayStanding({ kind, set }: Standing) {
  if (kind === 'planned') return 'Testing'
  if (kind === 'given back') return 'Given back'
  if (kind === 'free') return 'Not taken'
  return set ? `Taken, weapon set ${romanOf(set)}` : 'Taken'
}
function sayAmount({ points }: NodeWorth) {
  if (points < -1) return `Giving back all ${-points}:`
  if (points < 0) return 'Giving it back:'
  return points > 1 ? `All ${points}:` : ''
}
function sayWorth(worth: NodeWorth | undefined, point: string, picked: string[], names: Names) {
  if (!worth) return []
  if (worth.blocked) return [`Can't be reached with ${point}s`]
  if (!worth.diff) return []
  const gains = sayMoves(worth, picked, names)
  return [sayAmount(worth), ...(gains.length ? gains : ['Changes no number PoB2 shows'])]
}

export function NodeCard({ id }: { id: number }) {
  const { state } = useTree()
  const { picked, names } = useBuild()
  const node = state?.model.nodes.get(id)
  const spend = state && node ? paysWith(state.reach, node) : 'normal'
  const isRested = useRested()
  const { data: worth } = useAnswer('node', { id, colour: colourOf(spend) }, { enabled: isRested })
  if (!state || !node) return null

  const standing = standingOf(state.standings, node)
  const points = isHeld(standing) ? undefined : pointsTo(state.reach, node)
  const { one } = POINTS[spend]
  const lines = node.type === SOCKET ? [`By ${nearestNotable(state.model, node)}`] : node.lines
  return (
    <TextCard
      look={node.type === SMALL || node.type === SOCKET ? 'normal' : 'notable'}
      name={node.name}
      about={
        <span style={{ color: `var(${tokenOf(standing)})` }}>
          {sayStanding(standing)}
          {points && `, ${count(points, one)} away`}
        </span>
      }
      lines={lines}
      hints={[
        ...sayWorth(worth, one, picked, names),
        sayClick(standing, points, node.type === SOCKET),
      ]}
    />
  )
}

function sayClick({ kind }: Standing, points: number | undefined, isSocket: boolean) {
  if (kind === 'planned' || kind === 'given back') return 'Click to undo'
  if (kind === 'taken') return 'Click to give it back'
  if (!points) return ''
  return isSocket ? 'Click to test it, and see what a jewel could give' : 'Click to test it'
}
