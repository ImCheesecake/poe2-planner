import { useBuild, useChangeTests } from '@/build/build'
import { itemIn, without } from '@/domain/tests'
import type { BaseItem, MeasuredItem, Unique } from '@/engine/item-answers'
import type { Rarity } from '@/engine/types'
import { TextCard } from '@/features/card/Card'
import { useTestItem } from '@/features/gear/useItemTests'
import { OptionRow } from '../list/OptionRow'
import { ItemFace } from './ItemFace'
import { sayWearable } from './rows'

/** Lines PoB2 can't read are marked. */
const marked = (lines: string[], unread: string[]) =>
  lines.map((line) => (unread.includes(line) ? `${line} (PoB2 doesn't count this)` : line))

/** The test in this slot, and how to stop it. */
function useSlotTest(slot: string) {
  const { tests } = useBuild()
  const changeTests = useChangeTests()
  const test = itemIn(tests, slot)
  return { test, stop: () => changeTests(without(tests, test)), testItem: useTestItem() }
}

export type PastedOption = MeasuredItem & { id: string; text: string }
export function PastedRow({ slot, item }: { slot: string; item: PastedOption }) {
  const { test, stop, testItem } = useSlotTest(slot)
  const isTested = test?.pasted === item.id
  const unread = item.lines.filter((line) => line.unread).map(({ text }) => text)
  return (
    <OptionRow
      name={item.name}
      picture={<ItemFace name={item.name} base={item.on} mark="+" />}
      text={item.lines.map(({ text }) => text).join(', ')}
      warn={sayWearable(item, unread.length)}
      moves={item}
      state={isTested ? 'tested' : undefined}
      side={isTested && 'Testing'}
      card={
        <TextCard
          look={item.rarity.toLowerCase() as Rarity}
          name={item.name}
          about={item.base || item.type}
          lines={marked(
            item.lines.map(({ text }) => text),
            unread
          )}
        />
      }
      onPick={
        isTested
          ? stop
          : () =>
              testItem(
                { slot, text: item.text, off: [], add: [] },
                { name: item.name, pasted: item.id }
              )
      }
    />
  )
}

const sayVersion = ({ version }: Unique) => {
  if (!version) return ''
  const { names, count } = version
  if (names.length > 1) return `With ${names.join(', ')}, out of the ${count} it can have. `
  return `One of its ${[`${count} versions`, ...names].join(': ')}. `
}
export function UniqueRow({ slot, unique, worn }: { slot: string; unique: Unique; worn?: string }) {
  const { test, stop, testItem } = useSlotTest(slot)
  const { name, base, raw, lines, unread, level } = unique
  const isTested = !test?.pasted && test?.change.text === raw
  return (
    <OptionRow
      name={name}
      nameClass="text-unique"
      picture={<ItemFace name={name} base={base} mark="◆" />}
      side={isTested ? 'Testing' : worn === name ? 'Yours' : base}
      text={sayVersion(unique) + lines.join(', ')}
      warn={sayWearable(unique, unread.length)}
      moves={unique}
      state={isTested ? 'tested' : undefined}
      card={
        <TextCard
          look="unique"
          name={name}
          about={base + (level ? `, level ${level}` : '')}
          lines={marked(lines, unread)}
        />
      }
      onPick={isTested ? stop : () => testItem({ slot, text: raw, off: [], add: [] }, { name })}
    />
  )
}

interface BaseRowProps {
  slot: string
  base: BaseItem
  /** What it does, in words. */
  says: string
  isJewel: boolean
}
export function BaseRow({ slot, base, says, isJewel }: BaseRowProps) {
  const { test, stop, testItem } = useSlotTest(slot)
  const { name, raw, add = [], level } = base
  const isTested =
    !test?.pasted && test?.change.text === raw && test.change.add.join() === add.join()
  return (
    <OptionRow
      name={name}
      picture={
        <ItemFace name={isJewel ? (base.on?.[0] ?? name) : name} mark={isJewel ? '+' : '◇'} />
      }
      side={isTested ? 'Testing' : `level ${level}`}
      text={says}
      moves={base}
      state={isTested ? 'tested' : undefined}
      onPick={isTested ? stop : () => testItem({ slot, text: raw, off: [], add }, { name })}
    />
  )
}
