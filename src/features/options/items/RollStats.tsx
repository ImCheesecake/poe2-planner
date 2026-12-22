import { cn } from 'cn'
import { useAnswer } from '@/build/answers'
import { useBuild, useChangeTests } from '@/build/build'
import { hasGain, HIT_POOL, rangeRows, resultIds } from '@/domain/rolls'
import type { Test, TestOf } from '@/domain/tests'
import type { AffixKind } from '@/engine/item-answers'
import { useTestItem, type ItemChange } from '@/features/gear/useItemTests'
import { select, usePage } from '@/stores/page'
import { FoldedGroup } from '../list/OptionGroup'
import { ListNote, Measuring } from '../list/OptionList'
import { RollResult } from './RollResult'
import { RollGroup } from './RollGroup'
import { STAT_GRID } from './StatRow'
import { useBothEnds, useRollRows, useRolls } from './useRolls'

const KINDS: [AffixKind, string][] = [
  ['Suffix', 'Suffixes'],
  ['Prefix', 'Prefixes'],
]

interface RollStatsProps {
  item: ItemChange
  name: string
  test?: TestOf<'item'>
  /** The item is a blank one to roll on. */
  isBase: boolean
  others: Test[]
}
/** What to roll on an item: every stat that helps this character, and what the ones you tick do together. */
export function RollStats({ item, name, test, isBase, others }: RollStatsProps) {
  const { names, picked } = useBuild()
  const testItem = useTestItem()
  const changeTests = useChangeTests()
  const pasted = usePage((page) => page.pasted.find(({ text }) => text === item.text)?.id)
  const asItIs = { slot: item.slot, text: item.text, off: [], add: [] }
  const { data: own } = useAnswer('item', asItIs, { tests: others, enabled: !isBase })
  const { answer, percent, error } = useRolls(item, others)
  const found = useRollRows(answer, others)
  const { ends, isOld } = useBothEnds(item, answer?.rolls ?? [], others, name)
  /** A base without stats is no change to your character, so the last tick you take away stops the test. */
  const change = (next: ItemChange) => {
    if (!isBase || next.add.length)
      return testItem(next, { name, pasted, tab: 'rolls', from: test })
    changeTests(others)
    select({ kind: 'item', slot: item.slot, tab: 'rolls', base: item.text })
  }
  if (error) return <Measuring>{error}</Measuring>
  if (!answer || !found) return <Measuring>Measuring what it can roll: {percent}%.</Measuring>
  if (answer.corrupted) return <ListNote>{name} is corrupted, so it can't get new stats.</ListNote>

  const { before, columns, rows, idle } = found
  const isSeen = (ids: string[]) => rows.some(({ roll }) => hasGain(roll, ids, names))
  const hasPool = columns.includes(HIT_POOL) && isSeen([HIT_POOL])
  const hasDamage = isSeen(columns.filter((id) => id !== HIT_POOL))
  const isOwn = !item.text || answer.instead === name
  return (
    <>
      <ListNote>
        Tick the stats you hope for. Each number goes from the weakest roll to the strongest
        {answer.itemLevel ? ` at item level ${answer.itemLevel}` : ''}. Your character sheet counts
        the strongest.
      </ListNote>
      {(hasPool || hasDamage) && (
        <div className={cn(STAT_GRID, 'hidden border-b pt-3 pb-1 text-right text-sm @2xl:grid')}>
          <span className="col-span-2 text-left">Stat</span>
          <span>{hasPool && 'Effective hit pool'}</span>
          <span>{hasDamage && 'Damage'}</span>
        </div>
      )}
      {KINDS.map(([kind, title]) => (
        <RollGroup
          key={kind}
          kind={kind}
          title={title}
          answer={answer}
          rows={rows.filter(({ roll }) => roll.kind === kind)}
          columns={columns}
          item={item}
          lines={own?.lines}
          onChange={change}
        />
      ))}
      <FoldedGroup title="Changes nothing for you" what="stat" isOpen={false}>
        {idle.map(({ id, text }) => (
          <span key={id} className="block px-1.5 py-0.5 text-sm text-muted-foreground">
            {text}
          </span>
        ))}
      </FoldedGroup>
      {(item.add.length > 0 || item.off.length > 0) && (
        <RollResult
          title={
            isOwn || !answer.instead
              ? `${name} with your ticks`
              : `From ${answer.instead} to this ${name}`
          }
          rows={ends && rangeRows(resultIds(picked, before), { now: before, ...ends }, names)}
          isOld={isOld}
        />
      )}
    </>
  )
}
