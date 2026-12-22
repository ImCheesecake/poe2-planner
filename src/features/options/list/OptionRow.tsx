import { cn } from 'cn'
import type { ReactNode } from 'react'
import { useBuild } from '@/build/build'
import { ChangeText } from '@/components/ChangeText'
import { breaksOf, isSaidUnderRow } from '@/domain/limits'
import { movesOf, saysTheSame } from '@/domain/moves'
import { writeChange, writeValue } from '@/domain/numbers'
import type { Moves } from '@/engine/types'
import { pointing } from '@/stores/pointed'
import { useMeasuredFrom, useShownColumns } from './list'
import { MoveChip } from './MoveChips'

export interface OptionRowProps {
  name: ReactNode
  picture?: ReactNode
  /** Small, behind the name. */
  side?: ReactNode
  /** What to know first, in the colour of a warning. */
  warn?: string
  /** Lines under the numbers, like when it counts and what PoB2 can't count. */
  notes?: string[]
  /** What it is, for a row without a card that says it. */
  text?: string
  points?: number
  moves?: Moves
  /** How the row's own numbers start, like those of a skill in its own row: they need no name there. */
  own?: string
  /** What to say when none of the numbers it shows move. */
  ifStill?: string
  /** Yours shows the numbers it is measured against, as the start the others differ from. */
  state?: 'tested' | 'yours'
  /** A row of several supports, with all their pictures in front. */
  isSet?: boolean
  isDimmed?: boolean
  nameClass?: string
  card?: ReactNode
  /** Its node on the tree. */
  node?: number
  onPick?: () => void
}

/** Something you could test: what it is, and what it does to the numbers. */
export function OptionRow(row: OptionRowProps) {
  const { name, moves = {}, state, onPick } = row
  const { names, hidden, numbers } = useBuild()
  const { columns, cells, twins, hasPoints, skill, isOnePart, isOnlyChosen } = useShownColumns()
  const { base } = useMeasuredFrom()
  const isTested = state === 'tested'
  const isYours = state === 'yours'
  const about = { card: row.card, node: row.node }
  const breaks = base && numbers ? breaksOf(moves, base, numbers.caps) : []
  const said = new Set([...columns, ...hidden, ...breaks.map(({ id }) => id)])
  // A part with a column is said, so its other numbers come only as far as PoB2's tooltip shows them.
  const isSaid = (id: string) =>
    said.has(id) || (!!twins[id] && saysTheSame(id, twins[id], names, moves.diff))
  const shows = (id: string | null) => {
    const info = id && names.infoOf(id)
    return !!info && !!writeChange(info, moves.diff?.[id]).text
  }
  const chips = isYours
    ? []
    : movesOf(moves, columns, names)
        .filter((id) => !isSaid(id))
        .filter((id) => !isOnlyChosen || !columns.some(shows) || isSaidUnderRow(id))
  const isStill = !!row.ifStill && !!moves.diff && chips.length === 0 && !cells.some(shows)
  const hasBelow =
    chips.length > 0 ||
    breaks.length > 0 ||
    isStill ||
    !!row.warn ||
    !!row.notes?.length ||
    !!row.text
  const chipName = (id: string) => {
    if (row.own && id.startsWith(row.own)) return names.nameOf(id).name
    return skill && !isOnePart ? names.sayPart(id, skill) : names.sayName(id, skill)
  }
  return (
    <button
      type="button"
      onClick={onPick}
      aria-pressed={isTested}
      className={cn(
        'grid min-h-11 w-full grid-cols-(--row) items-center gap-x-(--gap) gap-y-0.5 rounded-md border-b border-border/50 bg-card px-(--pad) py-[5px] text-left tabular-nums hover:bg-secondary',
        isTested && 'bg-accent ring-1 ring-testing ring-inset',
        isYours && 'text-primary',
        !onPick && 'cursor-default!',
        row.isDimmed && 'opacity-28'
      )}
      {...pointing(about, 'left')}
    >
      <span
        className={cn(
          'sticky left-0 z-1 col-span-2 items-center self-stretch rounded-l-md bg-inherit',
          row.isSet ? 'flex gap-2' : 'grid grid-cols-subgrid'
        )}
      >
        <span className={cn('flex shrink-0 items-center', row.isSet && '*:not-first:-ml-3')}>
          {row.picture}
        </span>
        <span className="text-[1rem] leading-tight">
          <span className={row.nameClass}>{name}</span>
          <span
            className={cn('block text-sm', isTested ? 'text-testing' : 'text-muted-foreground')}
          >
            {row.side}
          </span>
        </span>
      </span>
      {hasPoints && <span className="text-right text-muted-foreground">{row.points || ''}</span>}
      {cells.map((id, index) => {
        const info = id && names.infoOf(id)
        if (!id || !info) return <span key={id ?? index} />
        const value = base?.[id]
        return isYours ? (
          <span key={id} className="pr-(--cut) text-right whitespace-nowrap">
            {value === undefined ? '' : writeValue(info, value)}
          </span>
        ) : (
          <ChangeText
            key={id}
            change={writeChange(info, moves.diff?.[id])}
            className="pr-(--cut) text-right whitespace-nowrap"
          />
        )
      })}
      {hasBelow && (
        <span className="sticky left-(--stuck) col-[2/-1] flex max-w-(--below) flex-col gap-0.5 pb-0.5 text-sm leading-tight text-muted-foreground">
          {chips.length > 0 && (
            <span className="flex flex-wrap gap-x-3 gap-y-0.5">
              {chips.map((id) => {
                const change = writeChange(names.infoOf(id)!, moves.diff?.[id])
                return <MoveChip key={id} name={chipName(id)} change={change} />
              })}
            </span>
          )}
          {isStill && <span>{row.ifStill}</span>}
          {row.warn && <span className="text-worse">{row.warn}</span>}
          {breaks.length > 0 && (
            <span className="text-worse">{breaks.map(({ text }) => text).join('. ')}.</span>
          )}
          {row.notes?.map((note) => (
            <span key={note}>{note}</span>
          ))}
          {row.text && <span className="line-clamp-2 max-w-3xl">{row.text}</span>}
        </span>
      )}
    </button>
  )
}
