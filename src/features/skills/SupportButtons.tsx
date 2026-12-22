import { cn } from 'cn'
import { useBuild } from '@/build/build'
import { GemPicture } from '@/components/Sprite'
import type { Socket } from '@/domain/sockets'
import { EmptySocket } from '@/features/options/supports/SocketButtons'
import { usePage } from '@/stores/page'
import { pointing } from '@/stores/pointed'
import { SupportCard } from './SupportCard'
import { useOpenSupports } from './useOpenSupports'
import { useSockets } from './useSockets'

interface SupportButtonsProps {
  skill: string
  /** The supports to show until PoB2 has measured. */
  known: string[]
}
/** The sockets of a skill. A click opens what could go in one. */
export function SupportButtons({ skill, known }: SupportButtonsProps) {
  const { numbers } = useBuild()
  const open = usePage(({ selection }) =>
    selection?.kind === 'supports' && selection.skill === skill ? selection.socket : undefined
  )
  const openSupports = useOpenSupports()
  const { sockets = known.map(asKnown) } = useSockets(skill)
  return (
    <div className="flex flex-wrap gap-1">
      {sockets.map(({ key, gem, test }) => (
        <button
          key={key}
          type="button"
          aria-pressed={key === open}
          onClick={numbers && (() => openSupports(skill, key))}
          className={cn(
            'flex tappable min-h-7.5 items-center gap-1.5 rounded-full border bg-sunk py-0.5 pr-[9px] pl-1 text-sm hover:border-muted-foreground hover:text-white aria-pressed:border-primary',
            !gem && 'text-muted-foreground',
            test && 'border-testing text-testing aria-pressed:border-testing'
          )}
          {...(numbers && gem && pointing({ card: <SupportCard skill={skill} {...gem} /> }))}
        >
          {gem ? (
            <GemPicture name={gem.name} className="size-6" />
          ) : (
            <EmptySocket className="size-6" />
          )}
          {gem?.name ?? 'Empty socket'}
        </button>
      ))}
    </div>
  )
}
const asKnown = (name: string, index: number): Socket => ({
  key: `${index} ${name}`,
  gem: name ? { id: name, name } : undefined,
})
