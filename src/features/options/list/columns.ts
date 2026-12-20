import { differencesOf, type Diff, type NamedDifference, type StatKey } from '@/domain/stats'

/** Gear moves the same few stats, so those get their own column there. Every list says the rest in words. */
export const COLUMNS = {
  plain: ['damage', 'TotalEHP'],
  points: ['damage', 'TotalEHP'],
  gear: [
    'damage',
    'TotalEHP',
    'Life',
    'EnergyShield',
    'Mana',
    'FireResist',
    'ColdResist',
    'LightningResist',
    'ChaosResist',
  ],
  /** What a support adds to the damage by itself, next to the difference when it takes the place of another. */
  supports: ['damage'],
} as const satisfies Record<string, readonly StatKey[]>
export type ListLook = keyof typeof COLUMNS

/** The stats a change moves that have no column here. The average hit only says something new when the speed changes too. */
export function besides(diff: Diff | undefined, look: ListLook): NamedDifference[] {
  const all = differencesOf(diff)
  const has = (key: StatKey) => all.some((each) => each.key === key)
  return all.filter(({ key }) => {
    if (key === 'damage') return false
    if (key === 'TotalEHP') return look === 'supports'
    return key !== 'AverageHit' || has('Speed') || !has('damage')
  })
}
export const hasColumn = (look: ListLook, key: StatKey) =>
  (COLUMNS[look] as readonly StatKey[]).includes(key)
