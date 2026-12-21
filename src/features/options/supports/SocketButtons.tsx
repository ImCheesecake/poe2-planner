import { cn } from 'cn'
import { useBuild } from '@/build/build'
import { toneClass } from '@/components/ChangeText'
import { GemPicture } from '@/components/Sprite'
import { NameAndNote } from '@/components/NameAndNote'
import { movesOf } from '@/domain/moves'
import type { Names } from '@/domain/names'
import { writeChange } from '@/domain/numbers'
import { sayWait } from '@/domain/situations'
import type { Socket } from '@/domain/sockets'
import type { Support } from '@/engine/types'
import { SupportCard } from '@/features/skills/SupportCard'
import { changePage } from '@/stores/page'
import { pointing } from '@/stores/pointed'

/** The first number you picked that a support moves, or else the first PoB2 would show. */
function worthOf(support: Support | undefined, skill: string, picked: string[], names: Names) {
  const wait = support?.waits?.[0]
  if (wait) return { text: sayWait(wait) }
  const [first] = support ? movesOf(support, picked, names) : []
  if (!first) return { text: support ? 'No number PoB2 counts' : '' }
  const change = writeChange(names.infoOf(first)!, support?.diff?.[first])
  return { text: `${names.sayName(first, skill)} ${change.text}`, tone: change.tone }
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
  const { picked, names } = useBuild()
  return (
    <div
      role="group"
      aria-label="The socket to change"
      className="mb-2 grid grid-cols-[repeat(auto-fit,minmax(9.5rem,1fr))] gap-1.5"
    >
      {sockets.map(({ key, gem, test }) => {
        const support = worth.find(({ id }) => id === gem?.id)
        const { text, tone } = gem ? worthOf(support, skill, picked, names) : { text: '' }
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
