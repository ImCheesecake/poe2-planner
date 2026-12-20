import { useBuild } from '@/build/build'
import { PanelHeader } from '@/components/Panel'
import { ToggleButtons } from '@/components/ToggleButtons'
import { CHARM_SLOTS, labelOfSlot, ROMAN, SLOTS, SOCKET_PLACES, romanOf } from '@/domain/game'
import { listed } from '@/domain/words'
import { wearSet } from '@/stores/page'
import { GearSlot, JewelSlot } from './GearSlot'

/** The size of a cell follows the room there is. */
const CELLS =
  '[--cell:34px] max-md:[--cell:38px] 2xl:[--cell:47px] 2xl:[@container(height<660px)]:[--cell:40px] 2xl:[@container(height<600px)]:[--cell:34px] lg:[@container(height<526px)]:[--cell:28px]'

export function Gear() {
  const { me, numbers, setup } = useBuild()
  const sets = ROMAN.slice(0, numbers?.sets ?? 2)
  const charms = CHARM_SLOTS.filter((id, index) => me.items[id] || index < (numbers?.charms ?? 0))
  const elsewhere = Object.entries(me.items)
    .filter(([slot]) => !labelOfSlot(slot) && !slot.startsWith('Jewel '))
    .map(([, item]) => item.name)
  return (
    <section aria-label="Gear" className="shrink-0 panel">
      <PanelHeader title="Gear">
        <ToggleButtons
          label="Weapon set"
          className="ml-auto"
          choices={sets.map((roman, index) => ({
            value: String(index + 1),
            label: roman,
            title: `Weapon set ${romanOf(index + 1)}`,
          }))}
          value={String(setup.set)}
          onChange={(set) => wearSet(Number(set))}
        />
      </PanelHeader>
      <div
        className={`mx-auto grid w-fit grid-cols-[repeat(8,var(--cell))] grid-rows-[repeat(8,var(--cell))] gap-[calc(var(--cell)*0.128)] ${CELLS}`}
      >
        {SLOTS.map(({ id, label, row, column, height, width }) => (
          <GearSlot
            key={id}
            id={id}
            label={label}
            style={{ gridArea: `${row} / ${column} / span ${height} / span ${width}` }}
          />
        ))}
        <div className="col-span-4 col-start-3 row-start-7 flex justify-center gap-[inherit]">
          {charms.map((id) => (
            <GearSlot key={id} id={id} label="Charm" className="size-(--cell)" />
          ))}
        </div>
        {numbers?.sockets.slice(0, SOCKET_PLACES.length).map((socket, index) => (
          <JewelSlot
            key={socket.slot}
            socket={socket}
            style={{ gridArea: SOCKET_PLACES[index]?.join(' / ') }}
          />
        ))}
      </div>
      {elsewhere.length > 0 && (
        <p className="pt-1 text-sm text-muted-foreground">
          Also worn and counted: {listed(elsewhere)}.
        </p>
      )}
    </section>
  )
}
