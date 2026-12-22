/** Whose numbers the columns below are: a line as far as several of them go, up to the name. A long name grows to the left. */
export const GroupHead = ({ isWide, children }: { isWide: boolean; children: string }) => (
  <span className="flex items-center justify-end gap-2 text-right text-xs leading-tight font-normal text-muted-foreground">
    {isWide && <span aria-hidden className="min-w-0 flex-1 border-t" />}
    {children}
  </span>
)
