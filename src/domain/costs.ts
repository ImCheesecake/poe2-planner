import { prefixOf, type SkillNumbers } from './numbers'

/** What a skill can be paid with, by how PoB2 starts its numbers. */
const POOLS = [
  ['Mana', 'mana'],
  ['Life', 'life'],
  ['ES', 'energy shield'],
  ['Ward', 'ward'],
  ['Rage', 'rage'],
] as const

const amount = (value: number) => value.toLocaleString('en-US', { maximumFractionDigits: 1 })

/** What using a skill costs, each pool once: for a use, or a second for a skill you hold down. */
export function costsOf(part: SkillNumbers) {
  const cost = (key: string) => part.now[prefixOf(part) + key] ?? 0
  return POOLS.flatMap(([key, pool]) => {
    if (cost(`${key}Cost`)) return [`${amount(cost(`${key}Cost`))} ${pool}`]
    if (cost(`${key}PercentCost`)) return [`${amount(cost(`${key}PercentCost`))}% ${pool}`]
    if (cost(`${key}PerSecondCost`))
      return [`${amount(cost(`${key}PerSecondCost`))} ${pool} a second`]
    if (cost(`${key}PercentPerSecondCost`))
      return [`${amount(cost(`${key}PercentPerSecondCost`))}% ${pool} a second`]
    return []
  })
}
