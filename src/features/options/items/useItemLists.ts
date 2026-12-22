import { headOfItem } from '@/domain/words'
import { useAnswer, useAnswerInParts, useAnswers, useLooseItems } from '@/build/answers'
import { isCharm, isFlask, isJewel } from '@/domain/game'
import type { Test } from '@/domain/tests'
import { usePage } from '@/stores/page'

const UNIQUE_PARTS = 4

/** Every unique that fits the slot. Jewels have none, a unique jewel has to be pasted. */
export const useUniques = (slot: string, others: Test[]) =>
  useAnswerInParts('uniques', { slot }, UNIQUE_PARTS, { tests: others, enabled: !isJewel(slot) })

/** Bases with one stat, for jewels, flasks and charms. */
export const useBases = (slot: string, others: Test[]) =>
  useAnswer(
    'bases',
    { slot },
    {
      tests: others,
      enabled: isJewel(slot) || isFlask(slot) || isCharm(slot),
    }
  )

/** The items you pasted that fit here, each measured in this slot. */
export function usePastedFor(slot: string, others: Test[]) {
  const pasted = usePage((page) => page.pasted)
  const alone = useLooseItems(pasted.map(({ text }) => ({ text })))
  // A white item is a base to roll on, and nobody wears one as it is.
  const fitting = pasted.filter(
    ({ text }, index) =>
      !headOfItem(text).isWhite && alone[index]?.choices.some((choice) => choice.slot === slot)
  )
  const measured = useAnswers(
    'item',
    fitting.map(({ text }) => ({ slot, text })),
    { tests: others }
  )
  return fitting.flatMap((item, index) => {
    const answer = measured[index]
    return answer ? [{ ...answer, ...item }] : []
  })
}
