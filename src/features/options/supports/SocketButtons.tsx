import { cn } from 'cn'
import { useBuild } from '@/build/build'
import { toneClass } from '@/components/DifferenceText'
import { GemPicture } from '@/components/Sprite'
import { NameAndNote } from '@/components/NameAndNote'
import { sayWait } from '@/domain/situations'
import type { Socket } from '@/domain/sockets'
import { differencesOf, sayDifference } from '@/domain/stats'
import type { Support } from '@/engine/types'
import { SupportCard } from '@/features/skills/SupportCard'
import { changePage } from '@/stores/page'
import { pointing } from '@/stores/pointed'

export const sayNothing = (skill: string, main: string) =>
  skill === main ? 'No number in PoB2' : `Doesn't change ${main}`

/** The most important thing a support does for you. */
function worthOf(support: Support | undefined, nothing: string) {
  const wait = support?.waits?.[0]
  if (wait) return { text: sayWait(wait) }
  const gains = differencesOf(support?.diff)
  const first = gains.find(({ key }) => key === 'damage' || key === 'TotalEHP') ?? gains[0]
  if (first) return { text: sayDifference(first), tone: first.tone }
  return { text: support ? nothing : '' }
}

interface SocketButtonsProps {
  skill: string
  sockets: Socket[]
  open?: Socket
  /** What each support in them gives. */
  worth: Support[]
}
/** The sockets of the skill. The list below is about the one that is pressed. */
export function SocketButtons({ skill, sockets, open, worth }: SocketButtonsProps) {
  const { main } = useBuild()
  return (
    <div
      role="group"
      aria-label="The socket to change"
      className="mb-2 grid grid-cols-[repeat(auto-fit,minmax(9.5rem,1fr))] gap-1.5"
    >
      {sockets.map(({ key, gem, test }) => {
        const support = worth.find(({ id }) => id === gem?.id)
        const { text, tone } = gem ? worthOf(support, sayNothing(skill, main)) : { text: '' }
        return (
          <button
            key={key}
            type="button"
            aria-pressed={key === open?.key}
            onClick={() => changePage({ selection: { kind: 'supports', skill, socket: key } })}
            className={cn(
              'flex min-h-13 items-center gap-2 rounded-md border bg-sunk px-2 py-[5px] text-left hover:border-muted-foreground aria-pressed:border-primary aria-pressed:bg-accent',
              test && 'border-testing aria-pressed:border-testing'
            )}
            {...(gem && pointing({ card: <SupportCard skill={skill} {...gem} /> }))}
          >
            {gem ? (
              <GemPicture name={gem.name} className="size-8.5" />
            ) : (
              <EmptySocket className="size-8.5" />
            )}
            <NameAndNote
              name={gem?.name ?? 'Empty socket'}
              note={text}
              noteClass={toneClass(tone)}
            />
          </button>
        )
      })}
    </div>
  )
}

export const EmptySocket = ({ className }: { className: string }) => (
  <span
    aria-hidden
    className={cn(
      'block shrink-0 rounded-full border-[1.5px] border-dashed border-input',
      className
    )}
  />
)
