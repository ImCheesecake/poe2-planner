import { XIcon } from 'lucide-react'
import { Fragment, type CSSProperties, type ReactNode } from 'react'
import { useBuild } from '@/build/build'
import { GroupHead } from '@/components/GroupHead'
import { inGroups } from '@/domain/names'
import { parseId } from '@/domain/numbers'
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
const NUMBER = 'calc(var(--number) + var(--cut))'
/** The same columns in every row and in the heads. They share the room with the names, up to the right edge. Too many to fit, and the rows scroll sideways under the names. */
export function ListColumns({ view, children }: { view: ListView; children: ReactNode }) {
  const { cells, hasPoints } = view
  const numbers = [
    ...(hasPoints ? ['2.75rem'] : []),
    ...cells.map((id) => (id ? NUMBER : 'var(--space)')),
  ]
  const growing = numbers.map((width) => (width === NUMBER ? `minmax(${NUMBER},1fr)` : width))
  const style = {
    '--row': [PICTURE, 'minmax(var(--name),3fr)', ...growing].join(' '),
    '--stuck': `calc(${PICTURE} + var(--gap))`,
    '--below': `calc(100cqw - ${PICTURE} - var(--gap) - 2 * var(--pad))`,
    minWidth: `calc(${[PICTURE, 'var(--name)', ...numbers].join(' + ')} + ${numbers.length + 1} * var(--gap) + 2 * var(--pad))`,
  } as CSSProperties
  return (
    <ListViewContext value={view}>
      <div
        data-columns
        className="[--cut:--spacing(5)] [--gap:--spacing(0.5)] [--name:8rem] [--number:3.5rem] [--pad:--spacing(1.5)] [--space:0rem] max-md:[--pad:--spacing(0.5)] @5xl:[--name:12rem]"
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

/** Whose numbers they are, when that is one part of one skill: a heading would have nothing to set it apart from. */
const sayOnlyPart = (groups: { group?: string }[]) =>
  groups.length === 1 ? `Skill numbers are for ${groups[0]!.group}.` : ''

/** What each column is. Picking one sorts by it. */
export function OptionHeads({ rows, note }: { rows: Moves[]; note?: ReactNode }) {
  const { names } = useBuild()
  const view = useShownColumns()
  const { columns, cells, hasPoints, skill } = view
  const sortBy = useSortBy(view)
  const flipColumn = useFlipColumn()
  const far = sayFarBars(useFarBars(rows))
  const groups = inGroups(columns, names)
  const ofSkills = groups.filter(({ group }) => group)
  // Next to another skill's numbers a part alone doesn't say whose it is.
  const isOfOne = ofSkills.every(({ ids }) => parseId(ids[0]!).skill?.skill === skill)
  const head = (id: string, name: string, label: string) => (
    <button
      key={id}
      type="button"
      aria-label={`Sort by ${label}`}
      aria-pressed={id === sortBy}
      onClick={() => changePage({ sortBy: id })}
      className="tappable max-w-(--number) self-end text-right leading-tight hover:text-white aria-pressed:text-primary"
    >
      {name}
    </button>
  )
  return (
    <>
      <div className="in-view flex flex-wrap items-center gap-x-3 gap-y-1.5 px-1.5 pt-1 pb-2">
        <p className="flex min-w-60 flex-col gap-0.5 text-sm text-muted-foreground">
          <span>
            {note} {sayOnlyPart(ofSkills)} {rows.length > 0 && sayColumns(view)}
          </span>
          {far && <span>{far}</span>}
        </p>
        <span className="ml-auto">
          <ChooseColumns rows={rows} />
        </span>
      </div>
      <div className="sticky -top-2.5 z-2 grid grid-cols-(--row) items-end gap-x-(--gap) border-b bg-card px-(--pad) pb-1 text-sm text-foreground 2xl:-top-3.5">
        {ofSkills.length > 1 && (
          <>
            <span className={UNDER_NAMES} />
            {hasPoints && <span />}
            {groups.map(({ group, ids }, index) => (
              <Fragment key={ids[0]}>
                {index > 0 && <span />}
                <span
                  className="-ml-(--cut) min-w-0 pr-(--cut) pb-0.5"
                  style={{ gridColumn: `span ${ids.length}` }}
                >
                  {group && (
                    <GroupHead isWide={ids.length > 1}>
                      {names.headOf(ids[0]!, isOfOne ? skill : undefined) ?? group}
                    </GroupHead>
                  )}
                </span>
              </Fragment>
            ))}
          </>
        )}
        <span className={UNDER_NAMES} />
        {hasPoints && head('points', 'Points', 'points')}
        {cells.map((id, index) => {
          if (!id) return <span key={index} />
          const { name } = names.nameOf(id)
          return (
            <span key={id} className="flex items-end justify-end self-stretch">
              {head(id, name, names.sayName(id))}
              <NumberHelp id={id} name={name} />
              <Button
                variant="ghost"
                size="icon-xs"
                aria-label={`Remove the column ${names.sayName(id)}`}
                className="-mb-0.5 w-(--cut) text-muted-foreground"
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
