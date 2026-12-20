import type { Build } from '@/build/build'
import { usesCharm } from '@/build/questions'
import { romanOf, sayEnemy } from '@/domain/game'
import { sentences } from '@/domain/words'
import type { Selection } from '@/stores/page'

/** How the numbers are measured. */
export function footnotesOf(
  { me, main, numbers, setup, tests }: Build,
  selection: Selection | null
) {
  if (!numbers) return ''
  const { set, minion } = numbers
  const isOtherSet = set !== setup.set
  return sentences([
    `Against ${sayEnemy(me.enemy)}, with the situations that are on in the code.`,
    (set > 1 || isOtherSet) &&
      `Weapon set ${romanOf(set)} is out${isOtherSet ? `, because ${main} needs it` : ''}.`,
    usesCharm(tests, selection) ? 'Your charms are in use.' : "Flasks and charms aren't counted.",
    minion && `The damage is what one minion of ${main} does.`,
    'Survival is how much damage it takes to kill you, after your defences.',
    tests.length > 1 && "The rows overlap, so they don't add up exactly.",
  ])
}
