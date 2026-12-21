import { XIcon } from 'lucide-react'
import { Fragment, type CSSProperties, type ReactNode } from 'react'
import { useBuild } from '@/build/build'
import { inGroups } from '@/domain/names'
import { Button } from '@/components/ui/button'
import type { Moves } from '@/engine/types'
import { changePage } from '@/stores/page'
import { NumberHelp } from '@/features/numbers/NumberHelp'
import { AddNumbers } from './AddNumbers'
import { useSortBy } from './columns'
import { useFlipExtra } from './extra'
import { sayFarBars, useFarBars } from './far-bars'
import { ListViewContext, useShownColumns, type ListView } from './list'

const PICTURE = '2.25rem'
/** The same columns in every row and in the heads. Too many to fit, and the rows scroll sideways under the names. */
export function ListColumns({ view, children }: { view: ListView; children: ReactNode }) {
  const { cells, hasPoints } = view
  const numbers = [
    ...(hasPoints ? ['2.75rem'] : []),
    ...cells.map((id) => (id ? 'var(--number)' : 'var(--space)')),
  ]
  const style = {
    '--row': [PICTURE, 'minmax(8rem,1fr)', ...numbers].join(' '),
    '--stuck': `calc(${PICTURE} + var(--gap))`,
    '--below': `calc(100cqw - ${PICTURE} - var(--gap) - 2 * var(--pad))`,
    minWidth: `calc(${[PICTURE, '8rem', ...numbers].join(' + ')} + ${numbers.length + 1} * var(--gap) + 2 * var(--pad))`,
  } as CSSProperties
  return (
    <ListViewContext value={view}>
      <div
        data-columns
        className="[--gap:--spacing(2.5)] [--number:4rem] [--pad:--spacing(1.5)] [--space:--spacing(1)] max-md:[--gap:--spacing(1.5)] max-md:[--pad:--spacing(0.5)] xl:[--number:5rem]"
        style={style}
      >
        {children}
      </div>
    </ListViewContext>
  )
}

const UNDER_NAMES = 'sticky left-0 z-1 col-span-2 self-stretch bg-card'

function sayColumns({ chosen, columns }: ListView) {
  const sort = 'Pick one to sort by it.'
  if (!columns.length)
    return 'None of the numbers you picked change here. What each one changes is under its name.'
  if (!chosen.length)
    return `None of the numbers you picked change here. The columns are the ones most rows move. ${sort}`
  if (chosen.length === columns.length)
    return `The columns are the numbers you picked that this list changes. ${sort}`
  return `The columns are the numbers you picked and the ones most rows move. ${sort}`
}

/** What each column is. Picking one sorts by it. */
export function OptionHeads({ rows, note }: { rows: Moves[]; note?: ReactNode }) {
  const { extra, names } = useBuild()
  const view = useShownColumns()
  const { columns, cells, hasPoints } = view
  const sortBy = useSortBy(view)
  const flipExtra = useFlipExtra()
  const far = sayFarBars(useFarBars(rows))
  const head = (id: string, name: ReactNode, label: string) => (
    <button
      key={id}
      type="button"
      aria-label={`Sort by ${label}`}
      aria-pressed={id === sortBy}
      onClick={() => changePage({ sortBy: id })}
      className="min-h-7 tappable text-right leading-tight hover:text-white aria-pressed:text-primary"
    >
      {name}
    </button>
  )
  return (
    <>
      <div className="in-view flex flex-wrap items-start gap-x-3 gap-y-1.5 px-1.5 pt-1 pb-2">
        <p className="flex min-w-60 flex-1 flex-col gap-0.5 text-sm text-muted-foreground">
          <span>
            {note} {rows.length > 0 && sayColumns(view)}
          </span>
          {far && <span>{far}</span>}
        </p>
        <AddNumbers rows={rows} />
      </div>
      <div className="sticky -top-2.5 z-2 grid grid-cols-(--row) items-end gap-x-(--gap) border-b bg-card px-(--pad) pb-1 text-sm text-muted-foreground 2xl:-top-3.5">
        <span className={UNDER_NAMES} />
        {hasPoints && <span />}
        {inGroups(columns, names).map(({ group, ids }, index) => (
          <Fragment key={ids[0]}>
            {index > 0 && <span />}
            <span
              className="border-b pb-0.5 text-center leading-tight text-foreground empty:border-0"
              style={{ gridColumn: `span ${ids.length}` }}
            >
              {group}
            </span>
          </Fragment>
        ))}
        <span className={UNDER_NAMES} />
        {hasPoints && head('points', 'Points', 'points')}
        {cells.map((id, index) => {
          if (!id) return <span key={index} />
          const { name } = names.nameOf(id)
          const isExtra = extra.includes(id)
          return (
            <span key={id} className="relative flex items-end justify-end">
              {head(id, name, names.sayName(id))}
              <NumberHelp id={id} name={name} />
              {isExtra && (
                <Button
                  variant="ghost"
                  size="icon-xs"
                  aria-label={`Stop showing ${names.sayName(id)}`}
                  className="absolute -top-1 -left-1"
                  onClick={() => flipExtra(id)}
                >
                  <XIcon />
                </Button>
              )}
            </span>
          )
        })}
      </div>
    </>
  )
}
