import { cn } from 'cn'
import { XIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { useBuild, useChangeTests } from '@/build/build'
import { ChangeText } from '@/components/ChangeText'
import { GroupHead } from '@/components/GroupHead'
import { Button } from '@/components/ui/button'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { inGroups } from '@/domain/names'
import {
  sameKind,
  subtract,
  writeChange,
  writeValue,
  type NumberInfo,
  type Per,
  type Values,
} from '@/domain/numbers'
import { stop } from '@/domain/tests'
import type { Numbers } from '@/engine/types'
import { NumberHelp } from './NumberHelp'
import { TestName } from './TestName'

const TONES = {
  fire: 'text-fire',
  cold: 'text-cold',
  lightning: 'text-lightning',
  chaos: 'text-chaos',
}
const CELL = 'border-t px-2 py-1 text-right whitespace-nowrap'
const NAME = 'sticky left-0 z-1 bg-card text-left'

const NO_MOVE = 'Changes none of these numbers. Choose numbers adds those of other skills.'

interface Column {
  id: string
  info: NumberInfo
}
const valueIn = (values: Values) => (column: Column) =>
  column.id in values ? writeValue(column.info, values[column.id]!) : ''
const moves = (diff: Values) => (column: Column) => !!writeChange(column.info, diff[column.id]).text
const changeIn = (diff?: Values) => (column: Column) => (
  <ChangeText change={writeChange(column.info, diff?.[column.id])} />
)

const valueAndChange = (values: Values, diff: Values) => (column: Column) => (
  <>
    {valueIn(values)(column)}
    <span className="block text-sm font-normal">{changeIn(diff)(column)}</span>
  </>
)

interface NumbersRowProps {
  name: ReactNode
  columns: Column[]
  cell: (column: Column) => ReactNode
  className?: string
  /** What to say in place of the numbers. */
  instead?: string
}
const NumbersRow = ({ name, columns, cell, className, instead }: NumbersRowProps) => (
  <TableRow className={cn('border-0 hover:bg-transparent', className)}>
    <TableHead scope="row" className={cn(CELL, NAME, 'h-auto truncate font-normal')}>
      {name}
    </TableHead>
    {instead ? (
      <TableCell
        colSpan={columns.length}
        className={cn(CELL, 'text-left text-sm text-muted-foreground')}
      >
        {instead}
      </TableCell>
    ) : (
      columns.map((column) => (
        <TableCell key={column.id} className={CELL}>
          {cell(column)}
        </TableCell>
      ))
    )}
  </TableRow>
)

/** The numbers you picked: now, what each test changes, what you point at, and all your tests together. */
export function NumbersTable({ numbers }: { numbers: Numbers }) {
  const { tests, picked, names, isCurrent } = useBuild()
  const changeTests = useChangeTests()
  const { now, after, per, prefix } = numbers
  const damage = `${prefix}damage`
  const changeOf = (before: Values, kind: Per) =>
    sameKind(subtract(after, before, names.infoOf), damage, kind, per.after)
  // The column is named for the damage after your tests, so damage of another kind says what it is.
  const nowIn = (column: Column) => (
    <>
      {valueIn(now)(column)}
      {column.id === damage && per.now !== per.after && (
        <span className="block text-sm text-muted-foreground">a {per.now}</span>
      )}
    </>
  )
  const groups = inGroups(
    picked.filter((id) => names.infoOf(id)),
    names
  )
  const columns = groups.flatMap(({ ids }) => ids.map((id) => ({ id, info: names.infoOf(id)! })))
  const rows = tests.map((test, index) => {
    const measured = isCurrent ? numbers.changes[index] : undefined
    return {
      test,
      measured,
      diff: measured?.without && changeOf(measured.without, measured.per ?? per.after),
    }
  })
  const total = changeOf(now, per.now)
  const span = columns.length + 1

  return (
    <Table
      className="w-full table-fixed border-separate border-spacing-0 tabular-nums"
      style={{ minWidth: `calc(var(--name) + ${columns.length} * var(--column))` }}
    >
      <colgroup>
        <col className="w-(--name)" />
        {columns.map(({ id }) => (
          <col key={id} className="w-(--column)" />
        ))}
      </colgroup>
      <TableHeader>
        {/* The numbers of one skill need no heading: Main skill above the table names it. */}
        {groups.filter(({ group }) => group).length > 1 && (
          <TableRow className="border-0 hover:bg-transparent">
            <TableHead className={cn(NAME, 'h-auto')} />
            {groups.map(({ group, ids }) => (
              <TableHead
                key={ids[0]}
                colSpan={ids.length}
                className="h-auto px-2 pb-0.5 whitespace-normal"
              >
                {group && <GroupHead>{group}</GroupHead>}
              </TableHead>
            ))}
          </TableRow>
        )}
        <TableRow className="border-0 hover:bg-transparent">
          <TableHead className={cn(NAME, 'h-auto')}>
            <span className="sr-only">What you test</span>
          </TableHead>
          {columns.map(({ id, info }) => (
            <TableHead
              key={id}
              title={names.sayName(id)}
              className={cn(
                'h-auto px-2 pt-1 pb-1.5 text-right align-bottom text-sm leading-tight font-normal whitespace-normal text-foreground',
                info.tone && TONES[info.tone]
              )}
            >
              {names.nameOf(id).name}
              <NumberHelp id={id} name={names.nameOf(id).name} />
            </TableHead>
          ))}
        </TableRow>
      </TableHeader>
      <TableBody>
        <NumbersRow name="Now" columns={columns} cell={nowIn} />
        {rows.map(({ test, measured, diff }) => (
          <NumbersRow
            key={test.id}
            name={
              <span className="flex items-center justify-between gap-1">
                <TestName test={test} measured={measured} diff={diff} />
                <Button
                  variant="ghost"
                  size="icon-xs"
                  aria-label={`Stop testing ${test.name}`}
                  onClick={() => changeTests(stop(tests, test))}
                >
                  <XIcon />
                </Button>
              </span>
            }
            columns={columns}
            cell={changeIn(diff)}
            instead={diff && !columns.some(moves(diff)) ? NO_MOVE : undefined}
            className={cn(!isCurrent && 'opacity-45')}
          />
        ))}
        <TableRow className="border-0 hover:bg-transparent">
          <TableCell
            colSpan={span}
            className="border-t border-dashed p-0 text-muted-foreground italic"
          >
            <span className="in-view block px-2 py-1 whitespace-normal">
              Pick a row below to test it. Each test gets a row here.
            </span>
          </TableCell>
        </TableRow>
        {tests.length > 0 && (
          <NumbersRow
            name="With your tests"
            columns={columns}
            cell={valueAndChange(after, total)}
            className="bg-muted font-semibold *:bg-muted"
          />
        )}
      </TableBody>
    </Table>
  )
}
