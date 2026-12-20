import { cn } from 'cn'
import { XIcon } from 'lucide-react'
import type { CSSProperties, ReactNode } from 'react'
import { useBuild, useChangeTests } from '@/build/build'
import { toneClass } from '@/components/DifferenceText'
import { Button } from '@/components/ui/button'
import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { add, differenceOf, subtract, writeStat, type Diff, type StatTone } from '@/domain/stats'
import { stop, type Test } from '@/domain/tests'
import type { Numbers } from '@/engine/types'
import { usePointed } from '@/stores/pointed'
import { columnsFor, type Column } from './columns'
import { TestName } from './TestName'

const TONES: Record<StatTone, string> = {
  fire: 'text-fire',
  cold: 'text-cold',
  lightning: 'text-lightning',
  chaos: 'text-chaos',
}
/** In pixels, like the column widths, so the table keeps its size when the text grows on wide screens. */
const CELL =
  'border-t bg-card px-(--pad) py-[3px] text-right leading-[1.2] whitespace-nowrap 2xl:py-[4px]'
const KEY = 'text-[17px]/[1.2] 2xl:text-[20px]/[1.2]'
/** Whole pixels, or a line shows between two columns. */
const widthOf = ({ width }: Column) => `round(up, ${width} * var(--digit) + var(--pad) * 2, 1px)`

interface StatRowProps {
  name: ReactNode
  columns: Column[]
  write: (column: Column) => { text: string; className?: string }
  end?: ReactNode
  className?: string
  cellClass?: string
  nameClass?: string
  style?: CSSProperties
}
const StatRow = ({
  name,
  columns,
  write,
  end,
  className,
  cellClass,
  nameClass,
  style,
}: StatRowProps) => (
  <TableRow className={cn('border-0 hover:bg-transparent', className)} style={style}>
    <TableHead
      scope="row"
      className={cn(
        CELL,
        'sticky left-0 z-1 h-auto text-left leading-tight whitespace-normal',
        cellClass,
        nameClass
      )}
    >
      {name}
    </TableHead>
    {columns.map((column) => {
      const { text, className: tone } = write(column)
      return (
        <TableCell key={column.stat.key} className={cn(CELL, column.isKey && KEY, tone, cellClass)}>
          {text}
        </TableCell>
      )
    })}
    <TableCell className={cn(CELL, 'sticky right-0 z-1 p-0', cellClass)}>{end}</TableCell>
  </TableRow>
)

const difference = (diff?: Diff) => (column: Column) => {
  const { text, tone } = differenceOf(diff, column.stat.key)
  return { text, className: toneClass(tone) }
}

/** One row per change, one column per stat. At the bottom what you point at, then everything together. */
export function StatTable({ numbers }: { numbers: Numbers }) {
  const { tests, isCurrent } = useBuild()
  const changeTests = useChangeTests()
  const preview = usePointed(({ pointed }) => (isCurrent ? pointed?.preview : undefined))
  const { now, after } = numbers
  const diffOf = (index: number) => {
    const without = isCurrent ? numbers.changes[index]?.without : undefined
    return without && subtract(after, without)
  }
  const rows = tests.map((test, index) => ({ test, diff: diffOf(index) }))
  const columns = columnsFor(now, after, [
    subtract(after, now),
    ...rows.flatMap(({ diff }) => diff ?? []),
  ])
  const end = preview ? add(preview.from, preview.diff) : after
  const total = subtract(end, now)
  const least = `calc(var(--first) + var(--last) + ${columns.map(widthOf).join(' + ')})`
  const stopTest = (test: Test) => changeTests(stop(tests, test))

  return (
    <Table
      className="w-[calc(100%-1px)] table-fixed border-separate border-spacing-0 text-base"
      style={{ minWidth: least }}
    >
      <TableHeader>
        <TableRow className="border-0 hover:bg-transparent">
          <TableHead scope="col" className="sticky top-0 left-0 z-3 h-auto w-(--first) bg-card">
            <span className="sr-only">What you test</span>
          </TableHead>
          {columns.map((column) => (
            <TableHead
              key={column.stat.key}
              scope="col"
              style={{ width: widthOf(column) }}
              className={cn(
                'sticky top-0 z-2 h-auto bg-card px-(--pad) py-[3px] text-right align-bottom leading-none whitespace-normal text-muted-foreground',
                column.stat.tone && TONES[column.stat.tone]
              )}
            >
              <span
                className={
                  column.isKey ? 'text-[15px] 2xl:text-[17px]' : 'text-[13px] 2xl:text-[15px]'
                }
              >
                {column.name}
              </span>
            </TableHead>
          ))}
          <TableHead scope="col" className="sticky top-0 right-0 z-3 h-auto w-(--last) bg-card p-0">
            <span className="sr-only">Stop testing</span>
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        <StatRow
          name="Now"
          columns={columns}
          write={({ stat, isKey }) => ({
            text: writeStat(stat, now),
            className: isKey ? 'text-foreground' : 'text-muted-foreground',
          })}
          nameClass="text-muted-foreground"
        />
        {rows.map(({ test, diff }, index) => (
          <StatRow
            key={test.id}
            name={
              <TestName
                test={test}
                measured={isCurrent ? numbers.changes[index] : undefined}
                diff={diff}
              />
            }
            columns={columns}
            write={difference(diff)}
            className={cn(preview?.gone.includes(test.id) && 'line-through opacity-40')}
            cellClass={cn(!isCurrent && 'text-foreground/45')}
            end={
              <Button
                variant="ghost"
                size="icon-xs"
                aria-label={`Stop testing ${test.name}`}
                onClick={() => stopTest(test)}
              >
                <XIcon />
              </Button>
            }
          />
        ))}
      </TableBody>
      <TableFooter className="bg-transparent">
        <FootRow
          fromBottom={2}
          name={preview ? preview.name : 'Point at something'}
          columns={columns}
          write={difference(preview?.diff)}
          nameClass={preview ? 'text-foreground' : 'text-muted-foreground'}
          className={cn(!preview && 'max-md:hidden')}
        />
        <FootRow
          fromBottom={1}
          name="After"
          columns={columns}
          write={({ stat }) => ({
            text: writeStat(stat, end),
            className: toneClass(differenceOf(total, stat.key).tone),
          })}
        />
        <FootRow fromBottom={0} name="Difference" columns={columns} write={difference(total)} />
      </TableFooter>
    </Table>
  )
}

const FootRow = ({ fromBottom, nameClass, ...row }: StatRowProps & { fromBottom: number }) => (
  <StatRow
    {...row}
    cellClass="sticky z-2 h-(--foot) bg-secondary"
    nameClass={cn('z-3 truncate text-primary', nameClass)}
    className={cn('*:bottom-[calc(var(--from-bottom)*var(--foot))]', row.className)}
    style={{ '--from-bottom': fromBottom } as CSSProperties}
  />
)
