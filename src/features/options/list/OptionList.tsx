import { cn } from 'cn'
import { useEffect, type ReactNode } from 'react'
import { Panel, Status } from '@/components/Panel'
import { SearchField } from '@/components/SearchField'
import { Button } from '@/components/ui/button'
import { changePage, isItemBesideTree, usePage } from '@/stores/page'
import { OPTIONS_ID } from '../open-place'

interface OptionListProps {
  /** Beside the tree, where it can't take the whole height on a small screen. */
  isBesideTree?: boolean
  /** The rows are from before the last change. */
  isOld?: boolean
  children: ReactNode
}
/** The panel with everything that could go in the place you clicked. */
export function OptionList({ isBesideTree, isOld, children }: OptionListProps) {
  return (
    <Panel
      id={OPTIONS_ID}
      aria-label="What could go there"
      className={cn(
        'flex min-h-0 min-w-0 flex-col overflow-hidden py-0! pr-0! [grid-area:list] max-lg:scroll-mt-2 max-lg:in-data-[half=build]:hidden'
      )}
    >
      <div
        className={cn(
          '@container min-h-0 flex-1 scrolls py-2.5 pr-3.5 2xl:py-3.5 2xl:pr-5 [&>:not([data-columns])]:in-view',
          // As high as the screen, so that it scrolls itself and its heads stay in view.
          isBesideTree ? 'max-lg:max-h-175' : 'max-lg:max-h-[calc(100dvh-1rem)]',
          isOld && 'opacity-60'
        )}
      >
        {children}
      </div>
    </Panel>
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
  const isBesideTree = usePage(isItemBesideTree)
  useEffect(() => {
    usePage.setState({ listTitle: title })
  }, [title])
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
  <div className="in-view mb-2 flex flex-wrap items-center gap-1.5">
    <SearchField
      label={label}
      value={value}
      onChange={onChange}
      className="w-auto max-w-80 min-w-37.5 flex-1"
    />
    {children}
  </div>
)

export const Measuring = ({ children }: { children?: ReactNode }) => (
  <Status className="in-view px-1.5 py-2.5 text-muted-foreground">{children}</Status>
)
export const ListNote = ({ children }: { children?: ReactNode }) => (
  <p className="in-view px-1.5 pt-2 text-sm text-muted-foreground empty:hidden">{children}</p>
)
export const NothingFound = ({ typed }: { typed: string }) => (
  <ListNote>Nothing here matches "{typed}".</ListNote>
)
