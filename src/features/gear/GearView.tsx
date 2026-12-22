import { SideBySide } from '@/components/SideBySide'
import { ItemOptions } from '@/features/options/items/ItemOptions'
import { WornItems } from '@/features/options/items/WornItems'
import { usePage } from '@/stores/page'
import { Gear } from './Gear'
import { PastedItems } from './PastedItems'

export function GearView() {
  const selection = usePage((page) => page.selection)
  return (
    <SideBySide
      own={
        <div className="grid gap-2.5 lg:max-xl:grid-cols-[auto_minmax(0,1fr)]">
          <Gear />
          <PastedItems />
        </div>
      }
    >
      {selection?.kind === 'item' ? (
        <ItemOptions
          key={selection.slot}
          slot={selection.slot}
          tab={selection.tab}
          base={selection.base}
        />
      ) : (
        <WornItems />
      )}
    </SideBySide>
  )
}
