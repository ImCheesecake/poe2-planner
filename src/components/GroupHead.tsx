/** Whose numbers the columns below are: the name, and a line as far as they go. */
export const GroupHead = ({ children }: { children: string }) => (
  <span className="flex items-center gap-2 text-left leading-tight font-normal text-muted-foreground">
    {children}
    <span aria-hidden className="min-w-0 flex-1 border-t" />
  </span>
)
