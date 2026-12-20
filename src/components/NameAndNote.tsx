import { cn } from 'cn'
import type { ReactNode } from 'react'

interface NameAndNoteProps {
  name: ReactNode
  note?: ReactNode
  className?: string
  nameClass?: string
  noteClass?: string
}
/** A name with a smaller line below it. */
export const NameAndNote = ({ name, note, className, nameClass, noteClass }: NameAndNoteProps) => (
  <span className={cn('flex min-w-0 flex-col leading-tight wrap-break-word', className)}>
    <span className={cn('text-[1rem]', nameClass)}>{name}</span>
    <span className={cn('min-h-[1.2em] text-sm text-muted-foreground', noteClass)}>{note}</span>
  </span>
)
