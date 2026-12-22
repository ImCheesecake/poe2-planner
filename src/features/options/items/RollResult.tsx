import { cn } from 'cn'
import { toneClass } from '@/components/ChangeText'
import type { RangeRow } from '@/domain/rolls'

interface RollResultProps {
  title: string
  rows?: RangeRow[]
  /** PoB2 is still measuring the last tick. */
  isOld: boolean
}
/** What the ticked stats do together. It stays in view under the list. */
export const RollResult = ({ title, rows, isOld }: RollResultProps) => (
  <section
    aria-label={title}
    className="sticky -bottom-2.5 z-2 -mb-2.5 border-t bg-card px-1.5 pt-2 pb-3 2xl:-bottom-3.5 2xl:-mb-3.5"
  >
    <h3 className="pb-1 text-lg leading-tight">{title}</h3>
    {!rows && <p className="text-sm text-muted-foreground">Measuring.</p>}
    <dl
      aria-busy={isOld}
      className={cn(
        isOld && 'opacity-50',
        'grid grid-cols-2 gap-x-4 gap-y-1 tabular-nums @xl:grid-cols-4'
      )}
    >
      {rows?.map(({ id, name, now, after, tone }) => (
        <div key={id} className="leading-tight">
          <dt className="text-sm text-muted-foreground">{name}</dt>
          <dd className="whitespace-nowrap">
            <span className="text-muted-foreground">{now} → </span>
            <span className={toneClass(tone)}>{after}</span>
          </dd>
        </div>
      ))}
    </dl>
  </section>
)
