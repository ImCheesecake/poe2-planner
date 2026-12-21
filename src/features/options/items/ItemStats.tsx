import { useState } from 'react'
import { useAnswer } from '@/build/answers'
import { useBuild } from '@/build/build'
import { Button } from '@/components/ui/button'
import { InputGroup, InputGroupInput } from '@/components/ui/input-group'
import { isCharm, isFlask, isJewel, labelOfSlot } from '@/domain/game'
import { movesOf } from '@/domain/moves'
import type { Test, TestOf } from '@/domain/tests'
import { count, sayShortage, search } from '@/domain/words'
import { useTestItem, type ItemChange } from '@/features/gear/useItemTests'
import { useSocketName } from '@/features/tree/tree-context'
import { useListView, useOrder } from '../list/columns'
import { OptionGroup } from '../list/OptionGroup'
import { ListColumns, OptionHeads } from '../list/OptionHeads'
import { ListNote, Measuring, OptionSearch } from '../list/OptionList'
import { OptionRow } from '../list/OptionRow'

interface ItemStatsProps {
  slot: string
  item: ItemChange
  name: string
  test?: TestOf<'item'>
  others: Test[]
}
/** What each line of the item gives you, and what else could be on it. */
export function ItemStats({ slot, item, name, test, others }: ItemStatsProps) {
  const { numbers, picked, names } = useBuild()
  const socketName = useSocketName()
  const testItem = useTestItem()
  const [typed, setTyped] = useState('')
  const [stat, setStat] = useState('')
  const measured = useAnswer('item', { ...item }, { tests: others })
  const look = useAnswer('look', { ...item, all: true }, { tests: others })
  const put = (change: Partial<ItemChange>) =>
    testItem({ ...item, ...change }, { name, pasted: test?.pasted, tab: 'stats', from: test })
  const data = measured.data
  const matches = search(typed)
  const found = (look.data?.look ?? []).filter(({ text }) => !matches || matches(text))
  const rows = [...(data?.choices ?? []), ...(data?.lines ?? []), ...found]
  const view = useListView(rows)
  const order = useOrder(view)
  if (!data) return <Measuring>{measured.error?.message ?? 'Measuring every line.'}</Measuring>

  const possible = found.toSorted(order)
  const placeOf = (place: string) =>
    isJewel(place) ? `By ${socketName(place)}` : (labelOfSlot(place) ?? place)
  return (
    <ListColumns view={view}>
      <form
        className="in-view mb-2 flex flex-wrap items-center gap-1.5"
        onSubmit={(event) => {
          event.preventDefault()
          if (stat.trim()) put({ add: [...item.add, stat.trim()] })
          setStat('')
        }}
      >
        <InputGroup className="w-auto min-w-37.5 flex-1">
          <InputGroupInput
            aria-label="A stat to test on this item"
            placeholder="Type a stat, like +30% to Cold Resistance"
            value={stat}
            onChange={(event) => setStat(event.target.value)}
          />
        </InputGroup>
        <Button type="submit" variant="outline">
          Test this stat
        </Button>
      </form>
      {(possible.length > 0 || typed) && (
        <OptionSearch label="Find a stat" value={typed} onChange={setTyped} />
      )}
      <OptionHeads rows={rows} />
      {item.text && data.choices.length > 1 && (
        <OptionGroup title={isJewel(slot) ? 'Put it in the socket' : 'Wear it instead of'}>
          {data.choices.map((choice) => {
            const isHere = choice.slot === slot
            return (
              <OptionRow
                key={choice.slot}
                name={isJewel(choice.slot) ? placeOf(choice.slot) : (choice.worn ?? 'nothing')}
                side={choice.points ? count(choice.points, 'point') : placeOf(choice.slot)}
                picture={isHere && <span aria-hidden>✓</span>}
                moves={choice}
                state={isHere ? 'tested' : undefined}
                onPick={isHere ? undefined : () => put({ slot: choice.slot })}
              />
            )
          })}
        </OptionGroup>
      )}
      <OptionGroup title="What each line gives you" note="Click a line to take it off.">
        {data.lines.map((line, index) => (
          <OptionRow
            key={`${index} ${line.text}`}
            name={line.text}
            nameClass={line.off ? 'text-muted-foreground line-through' : 'text-modifier'}
            picture={
              <span aria-hidden className="text-muted-foreground">
                {line.off ? '+' : '✓'}
              </span>
            }
            side={line.off && 'Taken off'}
            moves={line}
            preview={false}
            warn={
              line.unread
                ? "PoB2 doesn't count this."
                : line.needed?.length
                  ? `Without it: ${sayShortage(line.needed)}.`
                  : ''
            }
            text={
              line.off || line.unread || line.needed?.length || movesOf(line, picked, names).length
                ? ''
                : 'Changes no number PoB2 shows.'
            }
            onPick={() =>
              put(
                line.added
                  ? { add: item.add.filter((_, at) => at !== line.added! - 1) }
                  : {
                      off: line.off
                        ? item.off.filter((at) => at !== index + 1)
                        : [...item.off, index + 1],
                    }
              )
            }
          />
        ))}
      </OptionGroup>
      <OptionGroup
        title="What else could be on it"
        note="The best tier you can wear, at its lowest roll, in place of the same stat."
      >
        {possible.map((other) => (
          <OptionRow
            key={other.text}
            name={other.text}
            side={`Item level ${other.level}`}
            picture={
              <span aria-hidden className="text-muted-foreground">
                +
              </span>
            }
            moves={other}
            preview={
              numbers && { name: other.text, diff: other.diff, from: numbers.after, gone: [] }
            }
            onPick={() => put({ off: other.off, add: other.add })}
          />
        ))}
      </OptionGroup>
      <Measuring>
        {look.error?.message ?? (look.isPending && 'Measuring what else can roll.')}
      </Measuring>
      {!isFlask(slot) && !isCharm(slot) && (
        <ListNote>
          A rare{' '}
          {isJewel(slot)
            ? 'jewel holds two prefixes and two suffixes'
            : 'holds three prefixes and three suffixes'}
          . This list doesn't stop you at that.
        </ListNote>
      )}
    </ListColumns>
  )
}
