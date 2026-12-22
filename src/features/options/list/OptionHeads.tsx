import { XIcon } from 'lucide-react'
import { Fragment, type CSSProperties, type ReactNode } from 'react'
import { useBuild } from '@/build/build'
import { inGroups } from '@/domain/names'
import { Button } from '@/components/ui/button'
import type { Moves } from '@/engine/types'
import { changePage } from '@/stores/page'
import { NumberHelp } from '@/features/numbers/NumberHelp'
import { ChooseColumns } from './ChooseColumns'
import { useSortBy } from './columns'
import { useFlipColumn } from './flip-column'
import { sayFarBars, useFarBars } from './far-bars'
import { ListViewContext, useShownColumns, type ListView } from './list'

const PICTURE = '2.75rem'
const WIDEST_NAME = '22rem'
/** The same columns in every row and in the heads, next to the names however wide the list is. Too many to fit, and the rows scroll sideways under the names. */
export function ListColumns({ view, children }: { view: ListView; children: ReactNode }) {
  const { cells, hasPoints } = view
  const numbers = [
    ...(hasPoints ? ['2.75rem'] : []),
    ...cells.map((id) => (id ? 'calc(var(--number) + var(--cut))' : 'var(--space)')),
  ]
  const style = {
    '--row': [PICTURE, `minmax(var(--name),${WIDEST_NAME})`, ...numbers].join(' '),
    '--stuck': `calc(${PICTURE} + var(--gap))`,
    '--below': `calc(100cqw - ${PICTURE} - var(--gap) - 2 * var(--pad))`,
    minWidth: `calc(${[PICTURE, 'var(--name)', ...numbers].join(' + ')} + ${numbers.length + 1} * var(--gap) + 2 * var(--pad))`,
  } as CSSProperties
  return (
    <ListViewContext value={view}>
      <div
        data-columns
        className="[--cut:--spacing(5)] [--gap:--spacing(1)] [--name:8rem] [--number:3.75rem] [--pad:--spacing(1.5)] [--space:--spacing(1)] max-md:[--pad:--spacing(0.5)] xl:[--number:4.25rem] @5xl:[--name:12rem]"
        style={style}
      >
        {children}
      </div>
    </ListViewContext>
  )
}

const UNDER_NAMES = 'sticky left-0 z-1 col-span-2 self-stretch bg-card'

const sayColumns = ({ columns }: ListView) =>
  columns.length
    ? 'Pick a column to sort by it.'
    : 'None of the numbers you picked change here. What each one changes is under its name.'

/** What each column is. Picking one sorts by it. */
export function OptionHeads({ rows, note }: { rows: Moves[]; note?: ReactNode }) {
  const { names } = useBuild()
  const view = useShownColumns()
  const { columns, cells, hasPoints, skill } = view
  const sortBy = useSortBy(view)
  const flipColumn = useFlipColumn()
  const far = sayFarBars(useFarBars(rows))
  const head = (id: string, name: ReactNode, label: string) => (
    <button
      key={id}
      type="button"
      aria-label={`Sort by ${label}`}
      aria-pressed={id === sortBy}
      onClick={() => changePage({ sortBy: id })}
      className="flex tappable items-end justify-end text-right leading-tight hover:text-white aria-pressed:text-primary"
    >
      {name}
    </button>
  )
  return (
    <>
      <div className="in-view flex flex-wrap items-center gap-x-3 gap-y-1.5 px-1.5 pt-1 pb-2">
        <p className="flex min-w-60 flex-col gap-0.5 text-sm text-muted-foreground">
          <span>
            {note} {rows.length > 0 && sayColumns(view)}
          </span>
          {far && <span>{far}</span>}
        </p>
        <ChooseColumns rows={rows} />
      </div>
      <div className="sticky -top-2.5 z-2 grid grid-cols-(--row) items-end gap-x-(--gap) border-b bg-card px-(--pad) pb-1 text-sm text-foreground 2xl:-top-3.5">
        <span className={UNDER_NAMES} />
        {hasPoints && <span />}
        {inGroups(columns, names).map(({ ids }, index) => (
          <Fragment key={ids[0]}>
            {index > 0 && <span />}
            <span
              className="border-b pb-0.5 text-center leading-tight text-foreground empty:border-0"
              style={{ gridColumn: `span ${ids.length}` }}
            >
              {names.headOf(ids[0]!, skill)}
            </span>
          </Fragment>
        ))}
        <span className={UNDER_NAMES} />
        {hasPoints && head('points', 'Points', 'points')}
        {cells.map((id, index) => {
          if (!id) return <span key={index} />
          const { name } = names.nameOf(id)
          return (
            <span key={id} className="relative flex items-end justify-end self-stretch pr-(--cut)">
              {head(id, name, names.sayName(id))}
              <NumberHelp id={id} name={name} />
              <Button
                variant="ghost"
                size="icon-xs"
                aria-label={`Remove the column ${names.sayName(id)}`}
                className="absolute right-0 -bottom-0.5 w-(--cut) text-muted-foreground"
                onClick={() => flipColumn(id, true)}
              >
                <XIcon />
              </Button>
            </span>
          )
        })}
      </div>
    </>
  )
}
