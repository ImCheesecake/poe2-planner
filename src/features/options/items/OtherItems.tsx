import { useState } from 'react'
import { flaskKind, isCharm, isJewel } from '@/domain/game'
import type { Values } from '@/domain/numbers'
import type { Test } from '@/domain/tests'
import { count, listed, search } from '@/domain/words'
import type { BaseItem } from '@/engine/item-answers'
import { useListView, useOrder } from '../list/columns'
import { FoldedGroup, OptionGroup } from '../list/OptionGroup'
import { ListColumns, OptionHeads } from '../list/OptionHeads'
import { ListNote, Measuring, NothingFound, OptionSearch } from '../list/OptionList'
import { BaseRow, PastedRow, UniqueRow } from './ItemRows'
import { useBases, usePastedFor, useUniques } from './useItemLists'

const whole = (value = 0) => Math.round(value).toLocaleString('en-US')
const sayFlask = (stats: Values, kind: 'Life' | 'Mana') =>
  `${whole(stats[`${kind}Flask`])} ${kind.toLowerCase()} in ${(stats[`${kind}FlaskTime`] ?? 0).toFixed(1)} s, ${count(stats[`${kind}FlaskUses`] ?? 0, 'use')}`

interface OtherItemsProps {
  slot: string
  others: Test[]
  worn?: string
}
/** What you pasted that fits here, and everything PoB2 knows for this slot. */
export function OtherItems({ slot, others, worn }: OtherItemsProps) {
  const [typed, setTyped] = useState('')
  const matches = search(typed)
  const fits = (...texts: string[]) => !matches || matches(texts.join('\n'))
  const isSocket = isJewel(slot)
  const kind = flaskKind(slot)

  const allPasted = usePastedFor(slot, others).filter((item) => fits(item.text))
  const uniques = useUniques(slot, others)
  const known = uniques.answers.flatMap((answer) => answer.uniques)
  const allFound = known.filter((unique) => fits(unique.name, unique.base, ...unique.lines))
  const bases = useBases(slot, others)
  const says = ({ stats, on = [], text = [], when }: BaseItem) =>
    kind
      ? sayFlask(stats, kind)
      : isSocket
        ? `On ${on.join(', ')}`
        : [text.join(', '), when].filter(Boolean).join('. ')
  const allBases = (bases.data?.bases ?? []).filter((base) => fits(base.name, says(base)))
  const view = useListView([...allPasted, ...allFound, ...allBases])
  const order = useOrder(view)
  const pasted = allPasted.toSorted(order)
  const found = allFound.toSorted(order)
  const useful = allBases
    .filter((base) => !isSocket || Object.keys(base.alone ?? {}).length)
    .toSorted(
      kind ? (a, b) => (b.stats[`${kind}Flask`] ?? 0) - (a.stats[`${kind}Flask`] ?? 0) : order
    )

  const isMeasuring = (!isSocket && !uniques.isDone) || bases.isLoading
  const isEmpty = !pasted.length && !found.length && !useful.length
  const next = !known.length && uniques.answers[0]?.next
  return (
    <ListColumns view={view}>
      <OptionSearch label="Find an item or a stat" value={typed} onChange={setTyped} />
      <OptionHeads rows={[...pasted, ...found, ...useful]} />
      <OptionGroup title="Pasted from the game">
        {pasted.map((item) => (
          <PastedRow key={item.id} slot={slot} item={item} />
        ))}
      </OptionGroup>
      {uniques.isDone && (
        <>
          <OptionGroup title="Uniques for your level" note="Every roll in the middle.">
            {found
              .filter((unique) => !unique.tooHigh)
              .map((unique) => (
                <UniqueRow key={unique.name} slot={slot} unique={unique} worn={worn} />
              ))}
          </OptionGroup>
          <FoldedGroup title="Uniques from a higher level" what="unique" isOpen={!!typed}>
            {found
              .filter((unique) => unique.tooHigh)
              .map((unique) => (
                <UniqueRow key={unique.name} slot={slot} unique={unique} worn={worn} />
              ))}
          </FoldedGroup>
        </>
      )}
      <OptionGroup
        title={
          isSocket
            ? `A jewel with one stat${worn ? ` instead of ${worn}` : ''}`
            : kind
              ? `${kind} flasks without stats`
              : 'Charms without stats'
        }
        note={
          allBases.length > useful.length
            ? `${allBases.length - useful.length} more stats change no number in PoB2.`
            : ''
        }
      >
        {useful.map((base) => (
          <BaseRow
            key={base.name + base.add?.join()}
            slot={slot}
            base={base}
            says={says(base)}
            isJewel={isSocket}
          />
        ))}
      </OptionGroup>
      <Measuring>
        {uniques.error ??
          bases.error?.message ??
          (isMeasuring &&
            (!isSocket
              ? `Measuring what could go here: ${uniques.percent}%.`
              : 'Measuring what could go here.'))}
      </Measuring>
      {typed && !isMeasuring && isEmpty && <NothingFound typed={typed} />}
      <ListNote>
        {isSocket
          ? `${bases.data?.points ? `The numbers include the ${count(bases.data.points, 'point')} to the socket. ` : ''}Stats are at their lowest roll. Unique jewels aren't in this list: paste one from the game.`
          : kind
            ? 'With what your nodes and gear do to flasks.'
            : isCharm(slot)
              ? 'Charms count as in use here, so the numbers are for when they are active.'
              : next && `Nothing goes next to ${next}.`}
      </ListNote>
    </ListColumns>
  )
}

/** What goes with the item you wear, when it brings skills. */
export function useLostWithItem(slot: string, others: Test[]) {
  const loses = useUniques(slot, others).answers[0]?.loses ?? []
  return loses.length ? `. Its ${listed(loses)} ${loses.length > 1 ? 'go' : 'goes'} with it` : ''
}
