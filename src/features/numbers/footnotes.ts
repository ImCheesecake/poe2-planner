import type { Build } from '@/build/build'
import { usesCharm } from '@/build/questions'
import { saySetOut, sentences } from '@/domain/words'
import type { Selection } from '@/stores/page'

/** How the numbers are measured. */
export function footnotesOf({ main, numbers, setup, tests }: Build, selection: Selection | null) {
  if (!numbers) return ''
  const { set } = numbers
  return sentences([
    (set > 1 || set !== setup.set) && saySetOut(set, setup.set, main),
    usesCharm(tests, selection) ? 'Your charms are in use.' : "Flasks and charms aren't counted.",
    tests.length > 1 && "What you try overlaps, so the changes don't add up exactly.",
  ])
}
