import { cn } from 'cn'
import { useBuild } from '@/build/build'
import { ToggleButtons } from '@/components/ToggleButtons'
import { Gear } from '@/features/gear/Gear'
import { YourNumbers } from '@/features/numbers/YourNumbers'
import { PastedItems } from '@/features/gear/PastedItems'
import { Options } from '@/features/options/Options'
import { Skills } from '@/features/skills/Skills'
import { Tree } from '@/features/tree/Tree'
import { changePage, usePage, type Half } from '@/stores/page'
import { usePasteItems } from './usePasteAnywhere'

/**
 * Mobile first: one column, your numbers on top and a switch between your build and the list. From lg your build is a
 * column next to them, and on the tree the tree and the list sit side by side. Until xl the tree needs that room.
 */
const LAYOUTS = {
  test: 'lg:grid-cols-[360px_minmax(0,1fr)] lg:[grid-template-areas:"build_table""build_list"] xl:grid-cols-[430px_minmax(0,1fr)]',
  tree: 'lg:grid-cols-[minmax(0,1fr)_440px] lg:[grid-template-areas:"table_table""map_list"] xl:grid-cols-[430px_minmax(0,1fr)_520px] xl:[grid-template-areas:"build_table_table""build_map_list"] 2xl:grid-cols-[430px_minmax(0,1fr)_640px]',
}

export function Work() {
  const view = usePage((page) => page.view)
  const half = usePage((page) => page.half)
  const { numbers, error } = useBuild()
  usePasteItems()
  return (
    <main
      data-view={view}
      data-half={half}
      className={cn(
        'flex min-h-0 flex-1 flex-col gap-2.5 px-2.5 lg:grid lg:grid-rows-[auto_minmax(0,1fr)]',
        LAYOUTS[view]
      )}
    >
      <YourNumbers className="[grid-area:table]" />
      <HalfSwitch />
      <div className="grid grid-cols-[minmax(0,1fr)] content-start gap-2.5 [grid-area:build] max-lg:in-data-[half=list]:hidden min-[860px]:max-lg:grid-cols-[430px_minmax(0,1fr)] lg:min-h-0 lg:scrolls lg:max-xl:in-data-[view=tree]:hidden">
        <Gear />
        <Skills />
        <PastedItems />
      </div>
      <Tree className="[grid-area:map] in-data-[view=test]:hidden max-lg:in-data-[half=build]:hidden" />
      {(numbers || error) && <Options />}
    </main>
  )
}

function HalfSwitch() {
  const half = usePage((page) => page.half)
  const listTitle = usePage((page) => page.listTitle)
  return (
    <ToggleButtons<Half>
      label="What shows"
      className="[grid-area:switch] lg:hidden"
      choices={[
        { value: 'build', label: 'Your build' },
        { value: 'list', label: listTitle || 'The list' },
      ]}
      value={half}
      onChange={(next) => changePage({ half: next })}
    />
  )
}
