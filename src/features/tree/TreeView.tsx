import { ItemOptions } from '@/features/options/items/ItemOptions'
import { usePage } from '@/stores/page'
import { AscendancyNodes } from './panel/AscendancyNodes'
import { TreePanel } from './panel/TreePanel'
import { Tree } from './Tree'

/** The tree next to what it gives you, what else is on it, or what a jewel could give in the socket you clicked. */
export function TreeView() {
  const selection = usePage((page) => page.selection)
  const spend = usePage((page) => page.spend)
  return (
    <div className="grid min-h-0 grid-cols-[minmax(0,1fr)] gap-2.5 max-xl:content-start xl:grid-cols-[minmax(0,1fr)_30rem]">
      <Tree />
      {selection?.kind === 'item' ? (
        <ItemOptions
          key={selection.slot}
          slot={selection.slot}
          tab={selection.tab}
          base={selection.base}
        />
      ) : spend === 'ascendancy' ? (
        <AscendancyNodes />
      ) : (
        <TreePanel />
      )}
    </div>
  )
}
