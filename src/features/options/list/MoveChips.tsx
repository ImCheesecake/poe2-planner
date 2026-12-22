import { useBuild } from '@/build/build'
import { toneClass } from '@/components/ChangeText'
import { movesOf } from '@/domain/moves'
import { writeChange, type Change } from '@/domain/numbers'
import type { Moves } from '@/engine/types'

export const MoveChip = ({ name, change }: { name: string; change: Change }) => (
  <span className={toneClass(change.tone)}>
    {name} {change.text}
  </span>
)

interface MoveChipsProps {
  moves: Moves
  /** The numbers to say first. */
  first: string[]
  /** Whether a number is said already. */
  isSaid: (id: string) => boolean
  most: number
  /** What to say when nothing moves. */
  ifStill?: string
}
/** What a change moves, for a place without columns. */
export function MoveChips({ moves, first, isSaid, most, ifStill }: MoveChipsProps) {
  const { names } = useBuild()
  if (!moves.diff) return null
  const ids = movesOf(moves, first, names).filter((id) => !isSaid(id))
  const more = ids.length - most
  return (
    <span className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-sm leading-tight text-muted-foreground tabular-nums">
      {ids.slice(0, most).map((id) => (
        <MoveChip
          key={id}
          name={names.sayName(id)}
          change={writeChange(names.infoOf(id)!, moves.diff?.[id])}
        />
      ))}
      {more > 0 && <span>and {more} more</span>}
      {!ids.length && ifStill}
    </span>
  )
}
