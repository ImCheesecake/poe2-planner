import { useState } from 'react'
import { useAnswerInParts, useNumbersWith } from '@/build/answers'
import { useBuild } from '@/build/build'
import { changesOf } from '@/build/questions'
import { parseId, type Values } from '@/domain/numbers'
import { atWeakest, byNeed, hasGain, HIT_POOL, notesOf, type RollNote } from '@/domain/rolls'
import { makeTest, type Test } from '@/domain/tests'
import type { Roll, Rolls } from '@/engine/item-answers'
import type { ItemChange } from '@/features/gear/useItemTests'

const PARTS = 3

/** The stats this item can roll, measured on the item without what you ticked, so a tick measures nothing again. */
export function useRolls({ slot, text }: ItemChange, others: Test[]) {
  const { answers, isDone, percent, error } = useAnswerInParts('rolls', { slot, text }, PARTS, {
    tests: others,
  })
  const [first] = answers
  const all: Rolls | undefined =
    isDone && first
      ? {
          ...first,
          rolls: answers.flatMap(({ rolls }) => rolls),
          idle: answers.flatMap(({ idle }) => idle),
        }
      : undefined
  return { answer: all, percent, error }
}

export interface RollRow {
  roll: Roll
  notes: RollNote[]
}
/** The stats that do something for this character with what to say of each, and the names of the ones that don't. */
export function useRollRows(answer: Rolls | undefined, others: Test[]) {
  const { names, picked, numbers } = useBuild()
  const before = useNumbersWith(others)?.after
  const damage = picked.filter((id) => parseId(id).skill)
  const columns = [...picked.filter((id) => id === HIT_POOL), ...damage]
  if (!answer || !before || !numbers) return null
  const about = { answer, before, caps: numbers.caps, names, picked }
  const all = answer.rolls.map((roll) => ({ roll, notes: notesOf(roll, about, columns) }))
  const isUseful = ({ roll, notes }: RollRow) => notes.length > 0 || hasGain(roll, columns, names)
  return {
    before,
    columns,
    rows: all.filter(isUseful).toSorted(byNeed),
    idle: [...all.filter((row) => !isUseful(row)).map(({ roll }) => roll), ...answer.idle],
  }
}

/** The character with the item at the weakest roll of every ticked stat, and at the strongest. The old ones stay while PoB2 measures. */
export function useBothEnds(item: ItemChange, rolls: Roll[], others: Test[], name: string) {
  const { isCurrent } = useBuild()
  const testOf = (change: ItemChange) => makeTest({ name, change: { kind: 'item', ...change } })
  const low = useNumbersWith([...others, testOf(atWeakest(item, rolls))])
  const high = useNumbersWith([...others, testOf(item)])
  const about = JSON.stringify([item, changesOf(others), rolls.length])
  const [shown, setShown] = useState<{ about: string; low: Values; high: Values }>()
  if (isCurrent && item.add.length && low && high && shown?.about !== about)
    setShown({ about, low: low.after, high: high.after })
  return { ends: shown, isOld: shown?.about !== about }
}
