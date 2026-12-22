import { cn } from 'cn'
import type { ReactNode } from 'react'
import { useBuild } from '@/build/build'
import type { NodeWorth } from '@/engine/types'
import { Effects } from '@/features/options/list/Effects'
import { pointing } from '@/stores/pointed'
import { NodeCard } from '../NodeCard'
import { NodeIcon } from '../NodeIcon'

const MOST_MOVES = 4

interface NodeRowProps {
  id: number
  name: string
  /** What it costs to get there. */
  cost: string
  lines: string[]
  /** What it does, once PoB2 has measured it. */
  worth?: Partial<NodeWorth>
  /** What to say when it moves no number. */
  ifStill: string
  note?: ReactNode
  isTested?: boolean
  onPick: () => void
}
/** A node you could take: what it says, what it costs, and what that does to your whole character. */
export function NodeRow(props: NodeRowProps) {
  const { id, name, cost, lines, worth, ifStill, note, isTested, onPick } = props
  const { numbers } = useBuild()
  return (
    <button
      type="button"
      aria-pressed={!!isTested}
      onClick={onPick}
      className={cn(
        'grid min-h-11 w-full grid-cols-[2.25rem_minmax(0,1fr)_auto] gap-x-2 rounded-md border-b border-border/50 px-1.5 py-2 text-left hover:bg-secondary',
        isTested && 'bg-accent ring-1 ring-testing ring-inset'
      )}
      {...pointing({ node: id, card: <NodeCard key={id} id={id} /> }, 'left')}
    >
      <NodeIcon id={id} className="size-8" />
      <span className="flex min-w-0 flex-col gap-1">
        <span className="leading-tight">
          <span className="text-[1.05rem] text-notable">{name}</span>
          {lines.map((line) => (
            <span
              key={line}
              className="block text-sm leading-snug whitespace-pre-line text-modifier"
            >
              {line}
            </span>
          ))}
        </span>
        {worth && numbers ? (
          <Effects change={worth} before={numbers.after} most={MOST_MOVES} ifStill={ifStill} />
        ) : (
          <span className="text-sm text-muted-foreground">Measuring</span>
        )}
        {note && <span className="text-sm leading-tight text-muted-foreground">{note}</span>}
      </span>
      <span className={cn('text-sm', isTested ? 'text-testing' : 'text-muted-foreground')}>
        {isTested ? 'Trying' : cost}
      </span>
    </button>
  )
}
