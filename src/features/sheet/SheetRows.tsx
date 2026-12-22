import { cn } from 'cn'
import type { ReactNode } from 'react'
import { toneClass } from '@/components/ChangeText'
import type { SheetRow } from '@/domain/sheet'
import { NumberHelp } from '@/features/numbers/NumberHelp'

export const SheetSection = ({ title, children }: { title: string; children: ReactNode }) => (
  <section className="border-t pt-1.5 pb-2">
    <h3 className="pb-0.5 text-lg">{title}</h3>
    {children}
  </section>
)

/** Each number once: as it is, and what it becomes with what you test. */
export const SheetRows = ({ rows }: { rows: SheetRow[] }) => (
  <dl className="flex flex-col gap-y-0.5 tabular-nums">
    {rows.map((row) => (
      <Row key={row.id} {...row} />
    ))}
  </dl>
)

function Row({ id, name, now, after, tone, note, isShort }: SheetRow) {
  return (
    <div className="flex items-baseline justify-between gap-x-2">
      <dt className="min-w-0 leading-tight">
        {name}
        <NumberHelp id={id} name={name} />
        {note && (
          <span className={cn('text-sm', isShort ? 'text-worse' : 'text-muted-foreground')}>
            {' '}
            {note}
          </span>
        )}
      </dt>
      <dd className="text-right whitespace-nowrap">
        <span className={cn(after && 'text-muted-foreground')}>{now}</span>
        {after && (
          <>
            <span className="text-muted-foreground"> → </span>
            <span className={cn('font-semibold', toneClass(tone))}>{after}</span>
          </>
        )}
      </dd>
    </div>
  )
}
