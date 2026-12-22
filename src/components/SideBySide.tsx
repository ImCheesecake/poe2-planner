import { cn } from 'cn'
import type { ReactNode } from 'react'

interface SideBySideProps {
  /** What you have. */
  own: ReactNode
  /** What could change about it. */
  children: ReactNode
  className?: string
}
/** What you have next to what could change about it. Below each other where the window is too narrow for both. */
export const SideBySide = ({ own, children, className }: SideBySideProps) => (
  <div
    className={cn(
      'grid min-h-0 grid-cols-[minmax(0,1fr)] content-start gap-2.5 xl:grid-cols-[22.5rem_minmax(0,1fr)] xl:content-stretch 2xl:grid-cols-[21rem_minmax(0,1fr)]',
      className
    )}
  >
    <div className="grid min-h-0 grid-cols-[minmax(0,1fr)] content-start gap-2.5 xl:scrolls">
      {own}
    </div>
    {children}
  </div>
)
