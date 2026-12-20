import { cn } from 'cn'
import type { ReactNode } from 'react'
import { DifferenceText } from '@/components/DifferenceText'
import { differenceOf, sayDifference, type Diff } from '@/domain/stats'
import { pointing, type Preview } from '@/stores/pointed'
import { besides, COLUMNS, hasColumn } from './columns'
import { rowGrid } from './grid'
import { useListLook, usePreview } from './list'

export interface OptionRowProps {
  name: ReactNode
  picture?: ReactNode
  /** Small, behind the name. */
  side?: ReactNode
  warn?: string
  text?: string
  points?: number
  diff?: Diff
  /** What a support adds by itself. */
  adds?: Diff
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
  const { name, diff, text, warn, state, isSet, onPick } = row
  const look = useListLook()
  const makePreview = usePreview()
  const isTested = state === 'tested'
  // What you test already has its own row in the table.
  const preview = row.preview ?? (!isTested && typeof name === 'string' && makePreview(name, diff))
  const about = { card: row.card, node: row.node, preview: preview || undefined }
  const isPoints = look === 'points'
  const hasText = !!(text || warn)
  return (
    <button
      type="button"
      onClick={onPick}
      aria-pressed={isTested}
      className={cn(
        rowGrid({ look, isSet }),
        'min-h-11 rounded-md hover:bg-secondary',
        isTested && 'bg-accent ring-1 ring-testing ring-inset',
        state === 'yours' && 'text-primary',
        !onPick && 'cursor-default!',
        row.isDimmed && 'opacity-28'
      )}
      {...pointing(about, 'left')}
    >
      <span
        className={cn(
          'flex items-center justify-center gap-[3px]',
          isSet && 'max-md:col-span-full max-md:justify-self-start'
        )}
      >
        {row.picture}
      </span>
      <span
        className={cn(
          'text-[1rem] leading-tight',
          !hasText && !isPoints && '@min-[860px]:col-span-2'
        )}
      >
        <span className={row.nameClass}>{name}</span>{' '}
        <span
          className={cn(
            'ml-1 text-sm whitespace-nowrap',
            isTested ? 'text-testing' : 'text-muted-foreground',
            !isPoints && '@min-[860px]:ml-0 @min-[860px]:block'
          )}
        >
          {row.side}
        </span>
      </span>
      {hasText && (
        <span
          className={cn(
            'order-1 col-[2/-1] line-clamp-2 text-sm leading-tight text-muted-foreground',
            isSet && 'max-md:col-span-full',
            !isPoints && '@min-[860px]:order-0 @min-[860px]:col-auto'
          )}
        >
          {warn && <span className="text-worse">{warn} </span>}
          {text}
        </span>
      )}
      {isPoints && <span className="text-right text-muted-foreground">{row.points || ''}</span>}
      {look === 'supports' && (
        <span data-stat="adds" className="text-right">
          {differenceOf(row.adds, 'damage').text}
        </span>
      )}
      {COLUMNS[look].map((key) => (
        <DifferenceText
          key={key}
          stat={key}
          difference={differenceOf(diff, key)}
          className={cn(
            'text-right whitespace-nowrap',
            !hasColumn('plain', key) && 'hidden @min-[860px]:block'
          )}
        />
      ))}
      <OtherStats diff={diff} isSet={isSet} />
    </button>
  )
}

function OtherStats({ diff, isSet }: Pick<OptionRowProps, 'diff' | 'isSet'>) {
  const look = useListLook()
  return (
    <span
      className={cn(
        'order-2 col-[2/-1] text-sm leading-tight text-muted-foreground empty:hidden',
        isSet && 'max-md:col-span-full',
        look !== 'points' &&
          '@min-[860px]:order-0 @min-[860px]:col-auto @min-[860px]:line-clamp-2 @min-[860px]:empty:block'
      )}
    >
      {besides(diff, look).map((each, index, all) => (
        <span
          key={each.key}
          className={cn(
            'mr-[0.4em] inline-block',
            hasColumn(look, each.key) && '@min-[860px]:hidden'
          )}
        >
          <DifferenceText difference={{ ...each, text: sayDifference(each) }} />
          {index < all.length - 1 && ','}
        </span>
      ))}
    </span>
  )
}
