import { MinusIcon, PlusIcon } from 'lucide-react'
import { useBuild } from '@/build/build'
import { ToggleButtons } from '@/components/ToggleButtons'
import { Button } from '@/components/ui/button'
import { POINTS, romanOf, SPENDS, type Spend } from '@/domain/game'
import { count } from '@/domain/words'
import type { Numbers } from '@/engine/types'
import { spend, usePage } from '@/stores/page'
import { TreeCanvas } from './TreeCanvas'
import { TreeSearch } from './TreeSearch'
import { useTree } from './tree-context'

const COLOURS: Record<Spend, string> = {
  normal: 'text-points-normal!',
  red: 'text-points-red!',
  green: 'text-points-green!',
  blue: 'text-points-blue!',
  ascendancy: 'text-points-ascendancy!',
}
function sayPoints(kind: Spend, numbers?: Numbers) {
  if (!numbers) return kind === 'normal' ? 'points' : kind
  const used = numbers.points[kind] ?? 0
  if (kind === 'normal') return count(used, 'point')
  return kind === 'ascendancy'
    ? `${used} of ${POINTS.ascendancy.most} ascendancy`
    : `${used} ${kind}`
}

export function Tree({ className }: { className?: string }) {
  return (
    <section
      aria-label="Passive tree"
      className={`@container relative overflow-hidden panel bg-tree p-0! max-lg:h-140 max-md:h-115 ${className}`}
    >
      <TreeCanvas />
      <TreeSearch />
      <SpendButtons />
      <MoveButtons />
    </section>
  )
}

function SpendButtons() {
  const { numbers } = useBuild()
  const { mapRef } = useTree()
  const value = usePage((page) => page.spend)
  const sets = numbers?.sets ?? 2
  const choices = SPENDS.filter((kind) => (POINTS[kind].set ?? 0) <= sets).map((kind) => {
    const { set } = POINTS[kind]
    return {
      value: kind,
      label: sayPoints(kind, numbers),
      title: set ? `Counts only with weapon set ${romanOf(set)} out` : undefined,
      className: `${COLOURS[kind]} aria-pressed:border-current`,
    }
  })
  const choose = (next: Spend) => {
    spend(next)
    if (next === 'ascendancy') mapRef.current?.fit('ascendancy')
    else if (value === 'ascendancy') mapRef.current?.fit('mine')
  }
  return (
    <ToggleButtons
      label="The points a click spends"
      choices={choices}
      value={value}
      onChange={choose}
      className="absolute bottom-3 left-3 max-md:right-3 max-md:bottom-16! max-md:flex-wrap @max-[640px]:bottom-14"
    />
  )
}

function MoveButtons() {
  const { mapRef } = useTree()
  return (
    <div className="pointer-events-none absolute right-3 bottom-3 flex flex-col items-end gap-2 *:pointer-events-auto">
      <div className="flex flex-col gap-1.5 max-md:mb-23! @max-[640px]:mb-11">
        <Button
          variant="outline"
          size="icon-lg"
          aria-label="Zoom in"
          onClick={() => mapRef.current?.zoomBy(1.5)}
        >
          <PlusIcon />
        </Button>
        <Button
          variant="outline"
          size="icon-lg"
          aria-label="Zoom out"
          onClick={() => mapRef.current?.zoomBy(1 / 1.5)}
        >
          <MinusIcon />
        </Button>
      </div>
      <div className="flex gap-1.5">
        <Button variant="outline" onClick={() => mapRef.current?.fit('mine')}>
          My nodes
        </Button>
        <Button variant="outline" onClick={() => mapRef.current?.fit('all')}>
          Whole tree
        </Button>
      </div>
    </div>
  )
}
