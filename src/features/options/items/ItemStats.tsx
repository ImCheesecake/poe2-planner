import { useState } from 'react'
import { useAnswer } from '@/build/answers'
import { useBuild } from '@/build/build'
import { Button } from '@/components/ui/button'
import { InputGroup, InputGroupInput } from '@/components/ui/input-group'
import { isJewel } from '@/domain/game'
import { movesOf } from '@/domain/moves'
import type { Test, TestOf } from '@/domain/tests'
import { count, sayShortage } from '@/domain/words'
import { useTestItem, type ItemChange } from '@/features/gear/useItemTests'
import { useSocketName } from '@/features/tree/tree-context'
import { useListView } from '../list/columns'
import { OptionGroup } from '../list/OptionGroup'
import { ListColumns, OptionHeads } from '../list/OptionHeads'
import { Measuring } from '../list/OptionList'
import { OptionRow } from '../list/OptionRow'

interface ItemStatsProps {
  slot: string
  item: ItemChange
  name: string
  test?: TestOf<'item'>
  others: Test[]
}
/** What each line of the item gives you. */
export function ItemStats({ slot, item, name, test, others }: ItemStatsProps) {
  const { picked, names } = useBuild()
  const socketName = useSocketName()
  const testItem = useTestItem()
  const [stat, setStat] = useState('')
  const measured = useAnswer('item', { ...item }, { tests: others })
  const put = (change: Partial<ItemChange>) =>
    testItem({ ...item, ...change }, { name, pasted: test?.pasted, tab: 'stats', from: test })
  const data = measured.data
  const rows = [...(data?.choices ?? []), ...(data?.lines ?? [])]
  const view = useListView(rows, { isOnlyChosen: true })
  if (!data) return <Measuring>{measured.error?.message ?? 'Measuring every line.'}</Measuring>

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
        <InputGroup className="w-auto max-w-120 min-w-37.5 flex-1">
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
      <OptionHeads rows={rows} />
      {item.text && isJewel(slot) && data.choices.length > 1 && (
        <OptionGroup title="Put it in the socket">
          {data.choices.map((choice) => {
            const isHere = choice.slot === slot
            return (
              <OptionRow
                key={choice.slot}
                name={`By ${socketName(choice.slot)}`}
                side={choice.points && count(choice.points, 'point')}
                picture={isHere && <span aria-hidden>✓</span>}
                moves={choice}
                state={isHere ? 'tested' : undefined}
                onPick={isHere ? undefined : () => put({ slot: choice.slot })}
              />
            )
          })}
        </OptionGroup>
      )}
      <OptionGroup title="What each line gives you" note="Pick a line to take it off.">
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
    </ListColumns>
  )
}
