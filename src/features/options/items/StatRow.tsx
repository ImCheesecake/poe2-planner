import { cn } from 'cn'
import { useId } from 'react'
import { useBuild } from '@/build/build'
import { ChangeText, toneClass } from '@/components/ChangeText'
import { Checkbox } from '@/components/ui/checkbox'
import type { Change, NumberInfo } from '@/domain/numbers'
import { HIT_POOL, sayDamage, type RollNote } from '@/domain/rolls'

/** In a narrow list what a stat gives stands in one column, with the name of each number. */
export const STAT_GRID =
  'grid grid-cols-[1.5rem_minmax(0,1fr)_9.5rem] gap-x-2 px-1.5 @2xl:grid-cols-[1.5rem_minmax(0,1fr)_7rem_13rem]'

export interface StatRowProps {
  text: string
  notes: RollNote[]
  /** The numbers with a column. */
  columns: string[]
  gainOf: (info: NumberInfo, id: string) => Change
  isTicked: boolean
  isDisabled: boolean
  onFlip: () => void
}
/** A stat with a tick: its words, what to know about it, and what it gives. */
export function StatRow(props: StatRowProps) {
  const { text, notes, columns, gainOf, isTicked, isDisabled, onFlip } = props
  const { names } = useBuild()
  const id = useId()
  const gains = columns.flatMap((number) => {
    const info = names.infoOf(number)
    const change = info && gainOf(info, number)
    return change?.text ? [{ number, change }] : []
  })
  const pool = gains.find(({ number }) => number === HIT_POOL)
  const damage = columns.filter((number) => number !== HIT_POOL)
  return (
    <label
      htmlFor={id}
      className={cn(
        STAT_GRID,
        'min-h-11 border-b border-border/50 py-1.5 leading-tight tabular-nums',
        isTicked && 'bg-accent',
        isDisabled ? 'cursor-default' : 'cursor-pointer hover:bg-secondary'
      )}
    >
      <Checkbox
        id={id}
        checked={isTicked}
        disabled={isDisabled}
        onCheckedChange={onFlip}
        className="mt-0.5"
      />
      <span>
        <span className="text-modifier">{text}</span>
        <span className="block text-sm text-muted-foreground">
          {notes.map((note) => (
            <span key={note.text} className={toneClass(note.tone)}>
              {note.text}{' '}
            </span>
          ))}
        </span>
      </span>
      <span className="flex flex-col gap-y-1 text-right @2xl:contents">
        <span className="empty:hidden @2xl:empty:block">
          {pool && (
            <>
              <span className="text-sm @2xl:hidden">Effective hit pool </span>
              <ChangeText change={pool.change} className="whitespace-nowrap" />
            </>
          )}
        </span>
        <span className="flex flex-col">
          {gains
            .filter((gain) => gain !== pool)
            .map(({ number, change }) => (
              <span key={number}>
                <span className="text-sm">{sayDamage(number, damage, names)}</span>{' '}
                <ChangeText change={change} className="whitespace-nowrap" />
              </span>
            ))}
        </span>
      </span>
    </label>
  )
}
