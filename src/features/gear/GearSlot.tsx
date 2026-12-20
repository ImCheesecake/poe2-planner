import { cva } from 'class-variance-authority'
import { cn } from 'cn'
import type { CSSProperties, ReactNode } from 'react'
import { useLooseItem } from '@/build/answers'
import { useBuild } from '@/build/build'
import { ItemImage } from '@/components/ItemImage'
import { isJewel, slotInSet } from '@/domain/game'
import { itemPicture, type ItemPicture } from '@/domain/pictures'
import { itemIn } from '@/domain/tests'
import { textOfItem } from '@/domain/words'
import type { Rarity } from '@/engine/types'
import { openPlace } from '@/features/options/open-place'
import { useDimmed } from '@/features/tree/useDimmed'
import { useSocketName } from '@/features/tree/tree-context'
import { usePage } from '@/stores/page'
import { pointing } from '@/stores/pointed'
import { SlotCard } from './ItemCard'
import { stoppedBy } from './worn'

const slotLook = cva(
  'relative flex items-center justify-center rounded-[5px] border bg-black/20 hover:border-primary hover:ring-1 hover:ring-primary aria-pressed:border-primary aria-pressed:ring-1 aria-pressed:ring-primary',
  {
    variants: {
      rarity: {
        normal: '',
        magic: 'border-magic-edge bg-magic-edge/25',
        rare: 'border-rare-edge bg-rare-edge/22',
        unique: 'border-unique-edge bg-unique-edge/27',
      },
      isTested: { true: 'border-testing ring-1 ring-testing' },
      isOff: { true: 'opacity-28' },
    },
  }
)

interface Shown {
  name: string
  rarity: Rarity
  picture: ItemPicture | null
  text: string
  runes?: string[]
  free?: number
}
interface SlotButtonProps {
  slot: string
  label: string
  shown?: Shown
  style?: CSSProperties
  className?: string
  /** What an empty place says. */
  placeholder: string
}

function SlotButton({ slot, label, shown, placeholder, style, className }: SlotButtonProps) {
  const { tests, numbers } = useBuild()
  const isOpen = usePage(({ selection }) => selection?.kind === 'item' && selection.slot === slot)
  const isTested = !!itemIn(tests, slot)
  const blocker = shown && stoppedBy(numbers, slot)
  const isDimmed = useDimmed(shown?.text)
  const says = [
    `${label}: ${shown?.name ?? 'empty'}`,
    isTested && 'you are testing this',
    blocker && `doesn't count with ${blocker} on`,
  ]
  return (
    <button
      type="button"
      aria-label={says.filter(Boolean).join(', ')}
      aria-pressed={isOpen}
      className={cn(
        slotLook({ rarity: shown?.rarity, isTested, isOff: !!blocker || isDimmed }),
        className
      )}
      style={style}
      onClick={() => openPlace({ kind: 'item', slot })}
      {...(shown && pointing({ card: <SlotCard slot={slot} /> }))}
    >
      {shown?.picture ? (
        <ItemImage
          picture={shown.picture}
          className="h-auto max-h-full w-[calc(var(--cell)*var(--width))]"
          style={{ '--width': shown.picture.width / 47 }}
        />
      ) : (
        <SlotText>{shown?.name ?? placeholder}</SlotText>
      )}
      {shown?.runes && <Runes names={shown.runes} free={shown.free ?? 0} />}
    </button>
  )
}
const SlotText = ({ children }: { children: ReactNode }) => (
  <span className="max-h-full overflow-hidden px-px text-center text-[calc(var(--cell)*0.28)] leading-[1.1] wrap-anywhere">
    {children}
  </span>
)

function Runes({ names, free }: { names: string[]; free: number }) {
  const hole =
    'flex size-[calc(var(--cell)*0.64)] items-center justify-center rounded-full bg-black/55'
  return (
    <span className="absolute inset-0 flex flex-col items-center justify-center gap-1">
      {names.map((name, index) => {
        const picture = itemPicture(name)
        return (
          <span key={index} className={hole}>
            {picture && <ItemImage picture={picture} className="size-[85%]" />}
          </span>
        )
      })}
      {Array.from({ length: free }, (_, index) => (
        <span key={index} className={cn(hole, 'border-[1.5px] border-dashed border-testing')} />
      ))}
    </span>
  )
}

interface PlaceProps {
  id: string
  label: string
  style?: CSSProperties
  className?: string
}
/** A place in the gear, with the item you wear there or the one you test. */
export function GearSlot({ id, label, style, className }: PlaceProps) {
  const { me, tests, setup } = useBuild()
  const slot = slotInSet(id, setup.set)
  const worn = me.items[slot]
  const test = itemIn(tests, slot)
  const { data: tested } = useLooseItem({ ...test?.change }, !!test?.change.text)
  const shown: Shown | undefined = tested
    ? {
        name: tested.name,
        rarity: tested.rarity.toLowerCase() as Rarity,
        picture: itemPicture(tested.name, tested.on),
        text: tested.name,
      }
    : worn && { ...worn, picture: itemPicture(worn.name, worn.on), text: textOfItem(worn) }
  return <SlotButton {...{ slot, label, shown, style, className }} placeholder={label} />
}

interface SocketProps {
  socket: { slot: string; item?: string; on?: string }
  style: CSSProperties
}
/** A jewel socket on the tree. */
export function JewelSlot({ socket: { slot, item, on }, style }: SocketProps) {
  const socketName = useSocketName()
  const shown: Shown | undefined = item
    ? { name: item, rarity: 'rare', picture: itemPicture(item, on), text: item }
    : undefined
  const label = isJewel(slot) ? `Jewel socket by ${socketName(slot)}` : slot
  return <SlotButton {...{ slot, label, shown, style }} placeholder="Jewel" />
}
