import { cn } from 'cn'

/** Whose numbers the columns below are: a line as far as several of them go, up to the name. */
export const GroupHead = ({ isWide, children }: { isWide: boolean; children: string }) => (
  <span className="flex items-center gap-2 text-right leading-tight font-normal text-muted-foreground">
    <span aria-hidden className={cn('min-w-0 flex-1', isWide && 'border-t')} />
    {children}
  </span>
)
