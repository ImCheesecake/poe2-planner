import { cn } from 'cn'
import type { ReactNode } from 'react'
import { byStat, statOf, type Ranked } from '@/domain/stats'
import { changePage, usePage, type Rank } from '@/stores/page'
import { COLUMNS, hasColumn, type ListLook } from './columns'
import { rowGrid } from './grid'
import { useListLook } from './list'

const ranksFor = (look: ListLook): Rank[] => [
  ...(look === 'points' ? (['points'] as const) : []),
  ...COLUMNS[look],
]
/** The stat a list is sorted by. The one you chose can have no column here. */
export function useRank(look: ListLook): Rank {
  const rank = usePage((page) => page.rank)
  return ranksFor(look).includes(rank) ? rank : 'damage'
}

const HeadRow = ({ look, children }: { look: ListLook; children: ReactNode }) => (
  <div
    className={cn(
      rowGrid({ look }),
      'sticky -top-2.5 z-2 min-h-9 border-b bg-card text-muted-foreground 2xl:-top-3.5'
    )}
  >
    {children}
    <span className="hidden @min-[860px]:block">Other stats</span>
  </div>
)
/** The order of a list. Nearest first by points, then by damage. */
export const orderOf =
  (rank: Rank) => (a: Ranked & { points?: number }, b: Ranked & { points?: number }) =>
    rank === 'points'
      ? (a.points ?? 0) - (b.points ?? 0) || byStat('damage')(a, b)
      : byStat(rank)(a, b)

/** The first two columns have no head. With room, the third one hasn't either. */
const firstHead = (look: ListLook) =>
  look === 'points' ? 'first:col-start-3' : 'first:col-start-3 @min-[860px]:first:col-start-4'

/** What each column is. A click sorts by it. */
export function OptionHeads() {
  const look = useListLook()
  const rank = useRank(look)
  return (
    <HeadRow look={look}>
      {ranksFor(look).map((key) => {
        const name = key === 'points' ? 'Points' : statOf(key).name
        return (
          <button
            key={key}
            type="button"
            aria-label={`Sort by ${name.toLowerCase()}`}
            aria-pressed={key === rank}
            onClick={() => changePage({ rank: key })}
            className={cn(
              'min-h-7 tappable text-right hover:text-white aria-pressed:text-foreground aria-pressed:underline aria-pressed:underline-offset-[5px]',
              firstHead(look),
              look === 'gear' && 'text-sm leading-none',
              key !== 'points' && !hasColumn('plain', key) && 'hidden @min-[860px]:block'
            )}
          >
            {name}
          </button>
        )
      })}
    </HeadRow>
  )
}

const SUPPORT_HEADS = [
  ['Adds', 'What a support adds to the damage in an empty socket'],
  ['Difference', 'What changes when it goes in this socket'],
] as const
/** Both columns give the same order, so there is nothing to sort by. */
export const SupportHeads = () => (
  <HeadRow look="supports">
    {SUPPORT_HEADS.map(([name, about]) => (
      <span key={name} title={about} className={cn('text-right', firstHead('supports'))}>
        {name}
      </span>
    ))}
  </HeadRow>
)
