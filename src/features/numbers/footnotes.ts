import type { Build } from '@/build/build'
import { usesCharm } from '@/build/questions'
import { romanOf } from '@/domain/game'
import { sentences } from '@/domain/words'
import type { Selection } from '@/stores/page'

/** How the numbers are measured. */
export function footnotesOf({ main, numbers, setup, tests }: Build, selection: Selection | null) {
  if (!numbers) return ''
  const { set, minion } = numbers
  const isOtherSet = set !== setup.set
  return sentences([
    (set > 1 || isOtherSet) &&
      `Weapon set ${romanOf(set)} is out${isOtherSet ? `, because ${main} needs it` : ''}.`,
    minion && `The damage is what one minion of ${main} does.`,
    "Effective hit pool is PoB2's: how much of the enemy's average hit, again and again, it takes to kill you after your defences. It leaves out recovery, damage over time and being stunned, which have numbers of their own in Choose numbers.",
    usesCharm(tests, selection) ? 'Your charms are in use.' : "Flasks and charms aren't counted.",
    tests.length > 1 && "The rows overlap, so they don't add up exactly.",
  ])
}
