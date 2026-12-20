import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from 'cn'
import type { ReactNode } from 'react'
import gem from '@/pictures/head-gem.webp'
import magic from '@/pictures/head-magic.webp'
import normal from '@/pictures/head-normal.webp'
import notable from '@/pictures/head-notable.webp'
import rare from '@/pictures/head-rare.webp'
import unique from '@/pictures/head-unique.webp'

/** The game's title bars: fixed ends, and a middle that stretches. */
const titleBar = cva(
  'flex flex-col items-center justify-center border-0 border-solid border-transparent text-center text-[1.3rem]',
  {
    variants: {
      look: {
        normal: 'h-[58px] border-x-[47px] text-foreground',
        notable: 'h-[58px] border-x-[47px] text-notable',
        rare: 'h-[58px] border-x-[47px] text-rare',
        unique: 'h-[58px] border-x-[47px] text-unique',
        magic: 'h-11 border-x-[37px] text-modifier',
        gem: 'h-11 border-x-[37px] text-gem',
      },
    },
  }
)
export type CardLook = NonNullable<VariantProps<typeof titleBar>['look']>
const BARS: Record<CardLook, string> = {
  normal: `url("${normal}") 0 71 fill`,
  notable: `url("${notable}") 0 71 fill`,
  rare: `url("${rare}") 0 71 fill`,
  unique: `url("${unique}") 0 71 fill`,
  magic: `url("${magic}") 0 47 fill`,
  gem: `url("${gem}") 0 47 fill`,
}

interface CardProps {
  look: CardLook
  name: ReactNode
  base?: ReactNode
  children?: ReactNode
}
export const Card = ({ look, name, base, children }: CardProps) => (
  <>
    <h3 className={titleBar({ look })} style={{ borderImage: BARS[look] }}>
      <span>{name}</span>
      {base && <span>{base}</span>}
    </h3>
    <div className="flex flex-col items-center gap-2 px-4 pt-2.5 pb-3.5 text-center">
      {children}
    </div>
  </>
)

export const CardLines = ({ lines, className }: { lines?: ReactNode[]; className?: string }) =>
  !!lines?.length && (
    <div className={cn('flex flex-col', className)}>
      {lines.map((line, index) => (
        <span key={index}>{line}</span>
      ))}
    </div>
  )

interface TextCardProps {
  look: CardLook
  name: string
  about?: ReactNode
  text?: string
  lines?: string[]
  /** What it does for you, and what a click does. */
  hints?: (string | false | undefined)[]
}
export const TextCard = ({ look, name, about, text, lines, hints }: TextCardProps) => (
  <Card look={look} name={name}>
    {about && <div className="text-muted-foreground">{about}</div>}
    {text && <p>{text}</p>}
    <CardLines lines={lines} className="text-modifier" />
    <CardLines lines={hints?.filter(Boolean)} className="text-testing" />
  </Card>
)
