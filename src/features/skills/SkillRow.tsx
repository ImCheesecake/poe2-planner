import { cn } from 'cn'
import type { ReactNode } from 'react'
import { useBuild } from '@/build/build'
import { GemPicture } from '@/components/Sprite'
import { Badge } from '@/components/ui/badge'
import { useDimmed } from '@/features/tree/useDimmed'
import { pointing } from '@/stores/pointed'

interface SkillRowProps {
  name: string
  side: string
  /** Everything the search looks in. */
  text?: string
  /** Gems that come with it and are no supports. */
  brings?: string[]
  isTested?: boolean
  isGone?: boolean
  isOpen?: boolean
  onOpen?: () => void
  card?: ReactNode
  children?: ReactNode
}
export function SkillRow(props: SkillRowProps) {
  const { name, side, text, brings = [], isTested, isGone, isOpen, onOpen, card, children } = props
  const { main } = useBuild()
  const isDimmed = useDimmed(text ?? name)
  return (
    <li className={cn('pt-[5px] pb-2', (isGone || (isDimmed && text)) && 'opacity-28')}>
      <button
        type="button"
        aria-pressed={!!isOpen}
        onClick={onOpen}
        className="flex min-h-11 w-full items-center gap-2.5 rounded-md py-0.5 pr-1.5 pl-0.5 text-left hover:bg-secondary aria-pressed:bg-accent"
        {...(card && pointing({ card }))}
      >
        <GemPicture name={name} className="size-10 rounded-[5px] ring-1 ring-brass ring-inset" />
        <span className="min-w-0 leading-tight">
          <span className={cn('text-lg leading-tight', isTested && 'text-testing')}>{name}</span>
          {brings.map((gem) => (
            <span key={gem} className="flex items-center gap-1.5 text-sm text-muted-foreground">
              <GemPicture name={gem} className="size-5" />
              {gem}
            </span>
          ))}
        </span>
        {name === main && !isGone && <Badge variant="outline">Main skill</Badge>}
        <span className="ml-auto text-right text-sm text-muted-foreground">{side}</span>
      </button>
      {children}
    </li>
  )
}
