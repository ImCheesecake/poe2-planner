import { useBuild } from '@/build/build'
import { ToggleButtons } from '@/components/ToggleButtons'
import { GearView } from '@/features/gear/GearView'
import { Changes } from '@/features/sheet/Changes'
import { CharacterSheet } from '@/features/sheet/CharacterSheet'
import { SkillsView } from '@/features/skills/SkillsView'
import { TreeView } from '@/features/tree/TreeView'
import { changePage, usePage, type Half, type View } from '@/stores/page'
import { usePasteItems } from './usePasteAnywhere'

const VIEWS: Record<View, () => React.ReactNode> = {
  gear: GearView,
  skills: SkillsView,
  tree: TreeView,
}

/**
 * Your character stays beside whatever you change: a change to one thing breaks or mends another. On a phone a switch
 * shows one of the two. From xl both are as high as the window and scroll by themselves, before that the page does.
 */
export function Work() {
  const view = usePage((page) => page.view)
  const half = usePage((page) => page.half)
  const { numbers } = useBuild()
  usePasteItems()
  const View = VIEWS[view]
  return (
    <main
      data-half={half}
      className="grid min-h-0 flex-1 grid-cols-[minmax(0,1fr)] content-start gap-2.5 px-2.5 md:grid-cols-[17rem_minmax(0,1fr)] xl:grid-cols-[19rem_minmax(0,1fr)] xl:content-stretch"
    >
      <HalfSwitch />
      <div className="flex flex-col gap-2.5 max-md:in-data-[half=work]:hidden md:sticky md:top-2.5 md:max-h-[calc(100dvh-1.25rem)] md:scrolls md:self-start xl:static xl:max-h-none xl:min-h-0 xl:self-stretch">
        <Changes />
        <CharacterSheet />
      </div>
      <div className="grid min-h-0 min-w-0 max-md:in-data-[half=sheet]:hidden">
        {numbers || view !== 'tree' ? <View /> : null}
      </div>
    </main>
  )
}

function HalfSwitch() {
  const half = usePage((page) => page.half)
  const { tests } = useBuild()
  return (
    <ToggleButtons<Half>
      label="What shows"
      className="md:hidden"
      choices={[
        { value: 'work', label: 'What to change' },
        {
          value: 'sheet',
          label: tests.length ? `Your character (${tests.length} tried)` : 'Your character',
        },
      ]}
      value={half}
      onChange={(next) => changePage({ half: next })}
    />
  )
}
