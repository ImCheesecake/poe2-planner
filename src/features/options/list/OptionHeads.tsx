import { cn } from 'cn'
import { XIcon } from 'lucide-react'
import type { CSSProperties, ReactNode } from 'react'
import { useBuild } from '@/build/build'
import { inGroups } from '@/domain/names'
import { Button } from '@/components/ui/button'
import type { Moves } from '@/engine/types'
import { changePage } from '@/stores/page'
import { changePlan } from '@/stores/plans'
import { AddNumber } from './AddNumber'
import { useSortBy } from './columns'
import { ListViewContext, useShownColumns, type ListView } from './list'

/** The same columns in every row and in the heads. */
export function ListColumns({ view, children }: { view: ListView; children: ReactNode }) {
  const { columns, hasPoints } = view
  const template = [
    '2.25rem',
    'minmax(9rem,1fr)',
    ...(hasPoints ? ['2.75rem'] : []),
    ...columns.map(() => '5.5rem'),
  ].join(' ')
  return (
    <ListViewContext value={view}>
      <div style={{ '--row': template } as CSSProperties}>{children}</div>
    </ListViewContext>
  )
}

/** What each column is. A click sorts by it. */
export function OptionHeads({ rows, note }: { rows: Moves[]; note?: ReactNode }) {
  const { character, plan, extra, names } = useBuild()
  const view = useShownColumns()
  const { columns, hasPoints } = view
  const sortBy = useSortBy(view)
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
      <div className="flex flex-wrap items-start gap-x-3 gap-y-1.5 px-1.5 pt-1 pb-2">
        <p className="min-w-60 flex-1 text-sm text-muted-foreground">
          {note}{' '}
          {rows.length > 0 &&
            (columns.length
              ? 'The columns are the numbers you picked that this list changes. Click one to sort by it.'
              : 'None of the numbers you picked change here. What each one changes is under its name.')}
        </p>
        <AddNumber rows={rows} />
      </div>
      <div className="sticky -top-2.5 z-2 grid grid-cols-(--row) items-end gap-x-2.5 border-b bg-card px-1.5 pb-1 text-sm text-muted-foreground max-md:gap-x-1.5 max-md:px-0.5 2xl:-top-3.5">
        <span className={hasPoints ? 'col-span-3' : 'col-span-2'} />
        {inGroups(columns, names).map(({ group, ids }) => (
          <span
            key={ids[0]}
            className={cn('text-center text-xs leading-tight', group && 'border-b')}
            style={{ gridColumn: `span ${ids.length}` }}
          >
            {group}
          </span>
        ))}
        <span className="col-span-2" />
        {hasPoints && head('points', 'Points', 'points')}
        {columns.map((id) => {
          const { name } = names.nameOf(id)
          const isExtra = extra.includes(id)
          return (
            <span key={id} className="relative flex flex-col items-end">
              {head(id, name, names.sayName(id))}
              {isExtra && (
                <Button
                  variant="ghost"
                  size="icon-xs"
                  aria-label={`Stop showing ${names.sayName(id)}`}
                  className="absolute -top-1 -left-1"
                  onClick={() =>
                    changePlan(character.id, {
                      extra: plan.extra.filter((_, index) => extra[index] !== id),
                    })
                  }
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
