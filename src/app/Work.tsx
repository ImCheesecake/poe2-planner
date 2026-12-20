import { cn } from 'cn'
import { useBuild } from '@/build/build'
import { Gear } from '@/features/gear/Gear'
import { PastedItems } from '@/features/gear/PastedItems'
import { Options } from '@/features/options/Options'
import { Skills } from '@/features/skills/Skills'
import { StatDifferences } from '@/features/stats/StatDifferences'
import { Tree } from '@/features/tree/Tree'
import { usePage } from '@/stores/page'
import { usePasteItems } from './usePasteAnywhere'

/** The numbers on top, then what you have on the left and what could go there on the right. */
const LAYOUTS = {
  test: 'lg:grid-cols-[336px_372px_minmax(0,1fr)] lg:[grid-template-areas:"table_table_table""left_skills_right"] 2xl:grid-cols-[464px_540px_minmax(0,1fr)] md:max-lg:[grid-template-areas:"table_table""left_skills""right_right"] max-md:[grid-template-areas:"table""skills""left""right"]',
  tree: 'lg:grid-cols-[336px_minmax(0,1fr)_462px] lg:[grid-template-areas:"table_table_table""left_map_right"] 2xl:grid-cols-[464px_minmax(0,1fr)_640px] md:max-lg:[grid-template-areas:"table_table""left_right""map_map"] max-md:[grid-template-areas:"table""map""right""left"]',
}

export function Work() {
  const view = usePage((page) => page.view)
  const { numbers, error } = useBuild()
  usePasteItems()
  return (
    <main
      data-view={view}
      className={cn(
        'grid min-h-0 flex-1 grid-rows-[auto_minmax(0,1fr)] gap-2.5 px-2.5 max-lg:grid-rows-none max-md:grid-cols-[minmax(0,1fr)] md:max-lg:grid-cols-[336px_minmax(0,1fr)]',
        LAYOUTS[view]
      )}
    >
      <StatDifferences className="[grid-area:table]" />
      <div className="flex min-h-0 flex-col gap-2.5 [grid-area:left] lg:[container-type:size]">
        <Gear />
        <PastedItems />
      </div>
      <Skills />
      <Tree className="[grid-area:map] in-data-[view=test]:hidden" />
      {(numbers || error) && <Options />}
    </main>
  )
}
