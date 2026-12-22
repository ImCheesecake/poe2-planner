import { writeChange } from '@/domain/numbers'
import { flipHeld, flipRoll, isTicked, placesTaken, writeGain, type RollNote } from '@/domain/rolls'
import type { AffixKind, ItemLine, Roll, Rolls } from '@/engine/item-answers'
import type { ItemChange } from '@/features/gear/useItemTests'
import { OptionGroup } from '../list/OptionGroup'
import { StatRow } from './StatRow'
import type { RollRow } from './useRolls'

interface RollGroupProps {
  kind: AffixKind
  title: string
  answer: Rolls
  rows: RollRow[]
  columns: string[]
  item: ItemChange
  /** What each line of the item gives, once that is measured. */
  lines?: ItemLine[]
  onChange: (item: ItemChange) => void
}
/** The prefixes or the suffixes: the ones on the item, and every one that could be. */
export function RollGroup(props: RollGroupProps) {
  const { kind, title, answer, rows, columns, item, lines, onChange } = props
  const places = answer.places[kind]
  const taken = placesTaken(answer, item, kind)
  const isFull = taken >= places
  const replaced = new Set(
    answer.rolls.filter((roll) => isTicked(roll, item)).flatMap((roll) => roll.off)
  )
  // A need that a ticked stat covers is no warning any more.
  const isCovered = rows.some(
    ({ roll, notes }) => isTicked(roll, item) && notes.some((note) => note.isNeed)
  )
  const saying = (notes: RollNote[]) =>
    notes.map((note) => (note.isNeed && isCovered ? { ...note, tone: undefined } : note))
  const replacedBy = ({ off }: Roll) =>
    answer.held
      .filter((line) => off.includes(line.at))
      .map((line) => ({ text: `Replaces ${line.text}.` }))
  const held = answer.held.filter((line) => line.kind === kind && !replaced.has(line.at))
  return (
    <OptionGroup
      title={title}
      note={`${taken} of ${places} taken.${isFull ? ' Untick one to try another.' : ''}`}
    >
      {held.map(({ at, text }) => {
        const isOn = !item.off.includes(at)
        return (
          <StatRow
            key={at}
            text={text}
            notes={[{ text: isOn ? 'On it now.' : 'Taken off.' }]}
            columns={columns}
            gainOf={(info, id) => writeChange(info, lines?.[at - 1]?.diff?.[id] ?? 0)}
            isTicked={isOn}
            isDisabled={isFull && !isOn}
            onFlip={() => onChange(flipHeld(item, at))}
          />
        )
      })}
      {rows.map(({ roll, notes }) => {
        const isOn = isTicked(roll, item)
        const isInItsPlace = roll.off.some((at) => !item.off.includes(at))
        return (
          <StatRow
            key={roll.id}
            text={roll.text}
            notes={[...replacedBy(roll), ...saying(notes)]}
            columns={columns}
            gainOf={(info, id) => writeGain(info, roll.weakest[id], roll.diff[id])}
            isTicked={isOn}
            isDisabled={isFull && !isOn && !isInItsPlace}
            onFlip={() => onChange(flipRoll(item, roll))}
          />
        )
      })}
    </OptionGroup>
  )
}
