import { cn } from 'cn'
import type { ComponentProps, ReactNode } from 'react'

export const Panel = ({ className, ...props }: ComponentProps<'section'>) => (
  <section className={cn('panel', className)} {...props} />
)
interface PanelHeaderProps {
  title: ReactNode
  children?: ReactNode
  className?: string
}
export const PanelHeader = ({ title, children, className }: PanelHeaderProps) => (
  <div className={cn('mb-2 flex min-h-8 flex-wrap items-center gap-x-4 gap-y-1', className)}>
    <h2 className="text-2xl in-data-[small-title]:max-md:text-xl">{title}</h2>
    {children}
  </div>
)

/** Says what is going on, also to a screen reader. */
export const Status = ({ className, ...props }: ComponentProps<'p'>) =>
  props.children ? <p role="status" className={className} {...props} /> : null
