import { cn } from 'cn'
import type { ReactNode } from 'react'
import { useBuild } from '@/build/build'
import { ChangeText, toneClass } from '@/components/ChangeText'
import { movesOf } from '@/domain/moves'
import { writeChange, writeValue } from '@/domain/numbers'
import type { Moves } from '@/engine/types'
import { pointing, type Preview } from '@/stores/pointed'
import { useMeasuredFrom, useShownColumns } from './list'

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
  /** Yours shows the numbers it is measured against, as the start the others differ from. */
  state?: 'tested' | 'yours'
  /** A row of several supports, with all their pictures in front. */
  isSet?: boolean
  isDimmed?: boolean
  nameClass?: string
  card?: ReactNode
  /** For the table, while the mouse is on it. */
  preview?: Preview | false
  /** Its node on the tree. */
  node?: number
  onPick?: () => void
}

/** Something you could test: what it is, and what it does to the numbers. */
export function OptionRow(row: OptionRowProps) {
  const { name, moves = {}, state, onPick } = row
  const { names } = useBuild()
  const { columns, hasPoints, skill } = useShownColumns()
  const { makePreview, base } = useMeasuredFrom()
  const isTested = state === 'tested'
  const isYours = state === 'yours'
  // What you test already has its own row in the table.
  const preview =
    row.preview ??
    (!isTested && !isYours && typeof name === 'string' && makePreview(name, moves.diff))
  const about = { card: row.card, node: row.node, preview: preview || undefined }
  const chips = isYours ? [] : movesOf(moves, [], names).filter((id) => !columns.includes(id))
  const hasBelow = chips.length > 0 || !!row.warn || !!row.notes?.length || !!row.text
  return (
    <button
      type="button"
      onClick={onPick}
      aria-pressed={isTested}
      className={cn(
        'grid min-h-11 w-full grid-cols-(--row) items-center gap-x-(--gap) gap-y-0.5 rounded-md bg-card px-(--pad) py-[5px] text-left tabular-nums hover:bg-secondary',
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
          row.isSet ? 'flex gap-(--gap)' : 'grid grid-cols-subgrid'
        )}
      >
        <span
          className={cn(
            'flex shrink-0 items-center justify-center',
            row.isSet && '*:not-first:-ml-3'
          )}
        >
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
      {columns.map((id) => {
        const info = names.infoOf(id)
        if (!info) return <span key={id} />
        const value = base?.[id]
        return isYours ? (
          <span key={id} className="text-right whitespace-nowrap">
            {value === undefined ? '' : writeValue(info, value)}
          </span>
        ) : (
          <ChangeText
            key={id}
            change={writeChange(info, moves.diff?.[id])}
            className="text-right whitespace-nowrap"
          />
        )
      })}
      {hasBelow && (
        <span className="sticky left-(--stuck) col-[2/-1] flex max-w-(--below) flex-col gap-0.5 pb-0.5 text-sm leading-tight text-muted-foreground">
          {chips.length > 0 && (
            <span className="flex flex-wrap gap-1">
              {chips.map((id) => {
                const change = writeChange(names.infoOf(id)!, moves.diff?.[id])
                return (
                  <span key={id} className={cn('rounded-full border px-2', toneClass(change.tone))}>
                    {names.sayName(id, skill)} {change.text}
                  </span>
                )
              })}
            </span>
          )}
          {row.warn && <span className="text-worse">{row.warn}</span>}
          {row.notes?.map((note) => (
            <span key={note}>{note}</span>
          ))}
          {row.text && <span className="line-clamp-2">{row.text}</span>}
        </span>
      )}
    </button>
  )
}
