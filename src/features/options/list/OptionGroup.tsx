import { Children, useState, type ReactNode } from 'react'
import { Button } from '@/components/ui/button'
import { count } from '@/domain/words'
import { Measuring } from './OptionList'

interface OptionGroupProps {
  title?: string
  note?: string
  children?: ReactNode
}
const Group = ({ title, note, children }: OptionGroupProps) => (
  <section className="pt-2">
    {title && (
      <h3 className="in-view px-1.5 pt-0.5 pb-1 text-lg leading-tight 2xl:text-[1.1rem]">
        {title}
        {note && <span className="font-sans text-sm text-muted-foreground"> {note}</span>}
      </h3>
    )}
    {children}
  </section>
)
const Rows = ({ children }: { children: ReactNode }) => (
  <ul>
    {Children.map(children, (row) => (
      <li>{row}</li>
    ))}
  </ul>
)

/** Rows under a heading. Without rows there is no heading either. */
export const OptionGroup = ({ children, ...head }: OptionGroupProps) =>
  Children.count(children) > 0 && (
    <Group {...head}>
      <Rows>{children}</Rows>
    </Group>
  )

/** Keeps the place of a group that is still being measured, so the list doesn't move under the mouse. */
export const ComingGroup = ({ title, children }: OptionGroupProps) => (
  <Group title={title}>
    <div className="min-h-36">
      <Measuring>{children}</Measuring>
    </div>
  </Group>
)

interface FoldedGroupProps extends OptionGroupProps {
  /** What the rows are, for the button that shows them. */
  what: string
  isOpen: boolean
  /** Rows that also show while it is folded. */
  always?: ReactNode
}
/** Rows that are less likely what you look for. They show after a click. */
export function FoldedGroup({ what, isOpen, always, children, ...head }: FoldedGroupProps) {
  const [isUnfolded, setUnfolded] = useState(false)
  const amount = Children.count(children)
  if (!amount) return null
  if (isOpen || isUnfolded) return <OptionGroup {...head}>{children}</OptionGroup>
  return (
    <Group {...head}>
      <Rows>{always}</Rows>
      <Button
        variant="link"
        className="in-view px-1.5 text-muted-foreground underline"
        onClick={() => setUnfolded(true)}
      >
        Show {count(amount, what)}
      </Button>
    </Group>
  )
}
