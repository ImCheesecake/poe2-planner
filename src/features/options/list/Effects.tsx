import { useBuild } from '@/build/build'
import { breaksOf, type Swap } from '@/domain/limits'
import type { Values } from '@/domain/numbers'
import type { Moves } from '@/engine/types'
import { MoveChips } from './MoveChips'

interface EffectsProps {
  change: Swap & Moves
  /** The character before the change. */
  before: Values
  /** The numbers to say first. */
  first?: string[]
  most: number
  /** What to say when nothing moves. */
  ifStill?: string
}
/** What a change does, for a place without columns: first what something else has to repair, then what it moves. */
export function Effects({ change, before, first, most, ifStill }: EffectsProps) {
  const { numbers, picked } = useBuild()
  const breaks = numbers ? breaksOf(change, before, numbers.caps) : []
  const said = new Set(breaks.map(({ id }) => id))
  const isSaid = (id: string) => said.has(id)
  return (
    <>
      {breaks.map(({ text }) => (
        <span key={text} className="text-sm leading-tight text-worse">
          {text}
        </span>
      ))}
      <MoveChips
        moves={change}
        first={first ?? picked}
        isSaid={isSaid}
        most={most}
        ifStill={breaks.length ? undefined : ifStill}
      />
    </>
  )
}
