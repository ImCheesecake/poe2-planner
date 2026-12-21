import type { Build } from '@/build/build'
import { POINTS, SPENDS } from '@/domain/game'
import { groupOf, skillInstead } from '@/domain/tests'
import { count, listed, sayShortage, sentences } from '@/domain/words'
import type { Numbers } from '@/engine/types'

function sayLostSkills({ changes, groups }: Numbers, { tests }: Build) {
  const lost = [...new Set(changes.flatMap(({ loses }) => loses ?? []))].filter(
    (name) => !groupOf(groups, name) && !skillInstead(tests, name)
  )
  const comes = lost.length > 1 ? 'they come' : 'it comes'
  return lost.length && `You lose ${listed(lost)}: ${comes} from the item you replace.`
}
function sayMissingSpirit({ now, after }: Numbers) {
  const free = after.SpiritUnreserved ?? 0
  return free < 0 && free < (now.SpiritUnreserved ?? 0) && `You are ${-free} Spirit short.`
}
function sayTooManyPoints({ points }: Numbers) {
  const over = SPENDS.find((kind) => (points[kind] ?? 0) > (POINTS[kind].most ?? Infinity))
  if (!over) return ''
  const { one, most } = POINTS[over]
  return `That is ${count(points[over] ?? 0, one)}, the game gives ${most}.`
}
function sayMissingDamage({ now, after, per, prefix, missing }: Numbers, { main, setup }: Build) {
  const damage = `${prefix}damage`
  if (missing || !(damage in now || damage in after)) return ''
  if (!after[damage]) return `PoB2 has no damage number for ${main}.`
  return (
    per.now !== per.after &&
    `PoB2 counts ${main} a ${per.after} and ${setup.skill} a ${per.now}, so there is no difference in damage.`
  )
}

/** What to know about the whole, before the numbers. */
export function problemsOf(build: Build) {
  const { numbers, error, plan } = build
  if (error) return error
  if (!numbers) return ''
  return sentences([
    plan.startedOver && 'This is a new import, so your tests start over.',
    ...numbers.changes.flatMap(({ name, stops = [] }) =>
      stops.map((stop) => `${name} leaves no room for ${stop.name}.`)
    ),
    sayLostSkills(numbers, build) || '',
    numbers.short.length > 0 && `${sayShortage(numbers.short)}.`,
    sayMissingSpirit(numbers),
    sayTooManyPoints(numbers),
    sayMissingDamage(numbers, build),
  ])
}
