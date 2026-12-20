import { cn } from 'cn'
import type { ReactNode } from 'react'
import { useBuild } from '@/build/build'
import { Panel, Status } from '@/components/Panel'
import { SearchField } from '@/components/SearchField'
import { Button } from '@/components/ui/button'
import { changePage, usePage } from '@/stores/page'
import { OPTIONS_ID } from '../open-place'
import type { ListLook } from './columns'
import { ListLookContext } from './list'

interface OptionListProps {
  look?: ListLook
  /** The rows are from before the last change. */
  isOld?: boolean
  children: ReactNode
}
/** The panel with everything that could go in the place you clicked. */
export function OptionList({ look = 'plain', isOld, children }: OptionListProps) {
  const hasSteps = !useBuild().tests.length
  return (
    <ListLookContext value={look}>
      <Panel
        id={OPTIONS_ID}
        aria-label="What could go there"
        className={cn(
          'flex min-h-0 min-w-0 flex-col overflow-hidden p-0! [grid-area:right] max-lg:scroll-mt-60 max-md:scroll-mt-[calc(clamp(272px,42vh,380px)+8px)]',
          hasSteps && 'max-md:scroll-mt-2'
        )}
      >
        <div
          className={cn(
            '@container min-h-0 flex-1 scrolls px-3.5 py-2.5 2xl:px-5 2xl:py-3.5',
            look === 'points' && 'max-lg:max-h-175',
            isOld && 'opacity-60'
          )}
        >
          {children}
        </div>
      </Panel>
    </ListLookContext>
  )
}

interface OptionHeaderProps {
  title: string
  note?: ReactNode
  picture?: ReactNode
  /** Buttons. */
  children?: ReactNode
}
export function OptionHeader({ title, note, picture, children }: OptionHeaderProps) {
  const isBesideTree = usePage(({ view, selection }) => view === 'tree' && !!selection)
  return (
    <div className="mb-2 flex min-h-11 flex-wrap items-center gap-x-2.5 gap-y-1.5">
      {picture}
      <div className="min-w-45 flex-1">
        <h2 className="text-[1.375rem] leading-tight 2xl:text-[1.45rem]">{title}</h2>
        <p className="text-sm text-muted-foreground empty:hidden">{note}</p>
      </div>
      {children}
      {isBesideTree && (
        <Button variant="outline" onClick={() => changePage({ selection: null })}>
          Back to nodes
        </Button>
      )}
    </div>
  )
}

interface OptionSearchProps {
  label: string
  value: string
  onChange: (typed: string) => void
  children?: ReactNode
}
export const OptionSearch = ({ label, value, onChange, children }: OptionSearchProps) => (
  <div className="mb-2 flex flex-wrap items-center gap-1.5">
    <SearchField
      label={label}
      value={value}
      onChange={onChange}
      className="w-auto min-w-37.5 flex-1"
    />
    {children}
  </div>
)

export const Measuring = ({ children }: { children?: ReactNode }) => (
  <Status className="px-1.5 py-2.5 text-muted-foreground">{children}</Status>
)
export const ListNote = ({ children }: { children?: ReactNode }) => (
  <p className="px-1.5 pt-2 text-sm text-muted-foreground empty:hidden">{children}</p>
)
export const NothingFound = ({ typed }: { typed: string }) => (
  <ListNote>Nothing here matches "{typed}".</ListNote>
)
