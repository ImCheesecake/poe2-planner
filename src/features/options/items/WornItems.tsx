import { useAnswerInParts } from '@/build/answers'
import { useBuild } from '@/build/build'
import { itemPicture } from '@/domain/pictures'
import { isJewel, labelOfSlot, SLOTS, isFlask, slotInSet } from '@/domain/game'
import { count, listed, sayNotCounted, sayShortage, sentences } from '@/domain/words'
import type { WornWorth } from '@/engine/item-answers'
import { SlotCard } from '@/features/gear/ItemCard'
import { useSocketName } from '@/features/tree/tree-context'
import { useListView, useOrder } from '../list/columns'
import { DamageOf } from '../list/DamageOf'
import { ListNote, Measuring, OptionHeader, OptionList } from '../list/OptionList'
import { OptionGroup } from '../list/OptionGroup'
import { ListColumns, OptionHeads } from '../list/OptionHeads'
import { OptionRow } from '../list/OptionRow'
import { openPlace } from '../open-place'
import { ItemFace } from './ItemFace'

const PARTS = 3
const NAME_COLOURS = {
  normal: '',
  magic: 'text-modifier',
  rare: 'text-rare',
  unique: 'text-unique',
}

/** What else breaks when it comes off, and what of it PoB2 can't count. */
const sayAbout = ({ needed, loses, unread }: WornWorth) => [
  ...(needed.length ? [`Without it: ${sayShortage(needed)}.`] : []),
  ...(loses.length ? [`Brings ${listed(loses)}.`] : []),
  ...(unread ? [`${sayNotCounted(unread)}.`] : []),
]

/** For a character that wears nothing yet. */
const NothingWorn = () => (
  <OptionList>
    <OptionHeader
      title="You wear nothing yet"
      note="Paste an item from the game to see what it would give you, or pick a place to see the uniques for your level."
    />
  </OptionList>
)

/** What each item you have on gives you: the start for deciding which one to replace. */
export function WornItems() {
  const { me, setup } = useBuild()
  const socketName = useSocketName()
  const worn = useAnswerInParts('worn', {}, PARTS)
  const items = worn.answers.flatMap((answer) => answer.worn)
  const view = useListView(items, { isOnlyChosen: true })
  const order = useOrder(view)
  const placeOf = (slot: string) =>
    isJewel(slot) ? `Jewel by ${socketName(slot)}` : (labelOfSlot(slot) ?? slot)
  const empty = SLOTS.filter(({ id }) => !isFlask(id) && !me.items[slotInSet(id, setup.set)])
  if (worn.isDone && !items.length) return <NothingWorn />
  return (
    <OptionList>
      <OptionHeader
        title="What each item gives you"
        note="Your character now against the same place left empty. Pick one to see its stats line by line, and what else could go there."
      />
      <DamageOf />
      <ListColumns view={view}>
        <OptionHeads rows={items} />
        <OptionGroup>
          {items.toSorted(order).map((item) => (
            <OptionRow
              key={item.slot}
              name={item.name}
              nameClass={NAME_COLOURS[item.rarity]}
              side={placeOf(item.slot)}
              picture={
                <ItemFace
                  name={item.name}
                  base={item.on}
                  mark={itemPicture(item.name) ? '' : '◇'}
                />
              }
              moves={item}
              ifStill="Changes no number PoB2 shows."
              notes={sayAbout(item)}
              card={<SlotCard slot={item.slot} />}
              onPick={() => openPlace({ kind: 'item', slot: item.slot })}
            />
          ))}
        </OptionGroup>
      </ListColumns>
      <Measuring>{worn.error ?? (!worn.isDone && 'Measuring what you wear.')}</Measuring>
      {worn.isDone && (
        <ListNote>
          {sentences([
            empty.length > 0 &&
              `${count(empty.length, 'empty place')}: ${listed(empty.map(({ label }) => label.toLowerCase()))}.`,
            'Two items can raise the same number, so these don’t add up to the whole.',
          ])}
        </ListNote>
      )}
    </OptionList>
  )
}
