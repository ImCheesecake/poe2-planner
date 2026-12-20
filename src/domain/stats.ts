export type Per = 'hit' | 'second'
export type StatTone = 'fire' | 'cold' | 'lightning' | 'chaos'

const whole = (value: number) => Math.round(value).toLocaleString('en-US')
const percent = (value: number) => `${Math.round(value)}%`
const tenthOfPercent = (value: number) => `${Math.round(value * 10) / 10}%`
const decimals =
  (digits: number, unit = '') =>
  (value: number) =>
    value.toFixed(digits) + unit
/** PoB2 gives these as a factor: 1.5 is 50% more. */
const extra = (value: number) => percent(value * 100 - 100)
const ofFactor = (value: number) => percent(value * 100)

interface StatShape {
  name: string
  key: string
  write: (value: number) => string
  /** For a difference that is written another way than the stat itself. */
  writeDifference?: (value: number) => string
  short?: string
  tone?: StatTone
  lessIsBetter?: boolean
  /** Gets a column in the table only once something changes it. */
  onlyWhenChanged?: boolean
}

export const STATS = [
  { name: 'Damage', key: 'damage', write: whole },
  { name: 'Survival', key: 'TotalEHP', write: whole },
  { name: 'Average hit', key: 'AverageHit', write: whole },
  { name: 'Crit chance', key: 'PreEffectiveCritChance', write: tenthOfPercent },
  { name: 'Crit damage', key: 'CritMultiplier', write: extra, writeDifference: ofFactor },
  { name: 'Casts a second', key: 'Speed', write: decimals(2) },
  { name: 'Life cost', key: 'LifePercentCost', write: tenthOfPercent, lessIsBetter: true },
  { name: 'Mana cost', key: 'ManaCost', write: whole, lessIsBetter: true },
  { name: 'Life', key: 'Life', write: whole },
  { name: 'Energy shield', key: 'EnergyShield', write: whole },
  { name: 'Evasion', key: 'Evasion', write: whole },
  { name: 'Armour', key: 'Armour', write: whole },
  { name: 'Life a second', key: 'LifeRegenRecovery', write: decimals(1), short: 'Life regen' },
  { name: 'Mana', key: 'Mana', write: whole },
  { name: 'Mana a second', key: 'ManaRegenRecovery', write: decimals(1), short: 'Mana regen' },
  { name: 'Free Spirit', key: 'SpiritUnreserved', write: whole },
  { name: 'Fire', key: 'FireResist', write: percent, tone: 'fire' },
  { name: 'Cold', key: 'ColdResist', write: percent, tone: 'cold' },
  { name: 'Lightning', key: 'LightningResist', write: percent, tone: 'lightning' },
  { name: 'Chaos', key: 'ChaosResist', write: percent, tone: 'chaos' },
  { name: 'Strength', key: 'Str', write: whole, short: 'Str' },
  { name: 'Dexterity', key: 'Dex', write: whole, short: 'Dex' },
  { name: 'Intelligence', key: 'Int', write: whole, short: 'Int' },
  {
    name: 'Cooldown',
    key: 'Cooldown',
    write: decimals(2, ' s'),
    lessIsBetter: true,
    onlyWhenChanged: true,
  },
  {
    name: 'Area',
    key: 'AreaOfEffectRadiusMetres',
    write: decimals(1, ' m'),
    onlyWhenChanged: true,
  },
  { name: 'Damage over time', key: 'TotalDotDPS', write: whole, onlyWhenChanged: true },
  {
    name: 'Culling',
    key: 'CullMultiplier',
    write: extra,
    writeDifference: ofFactor,
    onlyWhenChanged: true,
  },
  { name: 'Runic ward', key: 'Ward', write: whole, onlyWhenChanged: true },
  {
    name: 'Move speed',
    key: 'MovementSpeedMod',
    write: extra,
    writeDifference: ofFactor,
    onlyWhenChanged: true,
  },
  { name: 'Life flask', key: 'LifeFlask', write: whole, onlyWhenChanged: true },
  {
    name: 'Life flask time',
    key: 'LifeFlaskTime',
    write: decimals(1, ' s'),
    lessIsBetter: true,
    onlyWhenChanged: true,
  },
  { name: 'Life flask uses', key: 'LifeFlaskUses', write: whole, onlyWhenChanged: true },
  { name: 'Mana flask', key: 'ManaFlask', write: whole, onlyWhenChanged: true },
  {
    name: 'Mana flask time',
    key: 'ManaFlaskTime',
    write: decimals(1, ' s'),
    lessIsBetter: true,
    onlyWhenChanged: true,
  },
  { name: 'Mana flask uses', key: 'ManaFlaskUses', write: whole, onlyWhenChanged: true },
] as const satisfies readonly StatShape[]

export type StatKey = (typeof STATS)[number]['key']
export interface Stat extends StatShape {
  key: StatKey
}
export type Diff = Partial<Record<StatKey, number>>
export type Stats = Diff & { per?: Per }

const ALL: readonly Stat[] = STATS
export const statOf = (key: StatKey): Stat => ALL.find((stat) => stat.key === key)!

export interface Difference {
  text: string
  tone?: 'better' | 'worse'
}
export interface NamedDifference extends Difference {
  key: StatKey
  name: string
}

/** A difference as it is shown. The text is empty when it rounds to zero. */
export function differenceOf(diff: Diff | undefined, key: StatKey): Difference {
  const value = diff?.[key] ?? 0
  const stat = statOf(key)
  const digits = (stat.writeDifference ?? stat.write)(Math.abs(value))
  if (!/[1-9]/.test(digits)) return { text: '' }
  return {
    text: (value > 0 ? '+' : '-') + digits,
    tone: value > 0 === !stat.lessIsBetter ? 'better' : 'worse',
  }
}

export const differencesOf = (diff: Diff | undefined): NamedDifference[] =>
  ALL.map(({ key, name }) => ({ key, name, ...differenceOf(diff, key) })).filter(({ text }) => text)

export const sayDifference = ({ name, text }: NamedDifference) => `${name} ${text}`
export const sayDifferences = (diff: Diff | undefined) =>
  differencesOf(diff).map(sayDifference).join(', ') || 'Changes no number'

export const isUseful = (diff: Diff | undefined) =>
  !!(differenceOf(diff, 'damage').text || differenceOf(diff, 'TotalEHP').text)

/** Damage a hit and damage a second are two different things, so they get no difference. */
export const isOtherDamage = (a: Stats, b: Stats) => !!a.per && !!b.per && a.per !== b.per

/** A stat the skill doesn't have is no loss of that stat. */
export const subtract = (after: Stats, before: Stats): Diff =>
  Object.fromEntries(
    ALL.map(({ key }) => [
      key,
      after[key] === undefined || (key === 'damage' && isOtherDamage(after, before))
        ? 0
        : after[key] - (before[key] ?? 0),
    ])
  )
export const add = (stats: Stats, diff: Diff | undefined): Stats => ({
  ...stats,
  ...Object.fromEntries(
    Object.entries(diff ?? {}).map(([key, value]) => [key, (stats[key as StatKey] ?? 0) + value])
  ),
})

const OF_A_HIT = new Set<StatKey>(['AverageHit', 'PreEffectiveCritChance', 'CritMultiplier'])
/** A stat as the table shows it. What PoB2 has no number for isn't zero. */
export function writeStat(stat: Stat, stats: Stats) {
  const value = stats[stat.key]
  const hasNone = stat.key === 'damage' ? !value : !stats.damage && OF_A_HIT.has(stat.key)
  return value === undefined || (hasNone && !value) ? '–' : stat.write(value)
}

export const nameOfDamage = (per?: Per) => (per ? `Damage a ${per}` : 'Damage')

/** A list row, by its name or else its text. */
export type Ranked = ({ name: string } | { text: string }) & { diff?: Diff }
const nameOf = (row: Ranked) => ('name' in row ? row.name : row.text)
/** Highest first by one stat, then by damage, survival and name. */
export const byStat = (key: StatKey) => (a: Ranked, b: Ranked) => {
  for (const each of [key, 'damage', 'TotalEHP'] as const) {
    const order = (b.diff?.[each] ?? 0) - (a.diff?.[each] ?? 0)
    if (order) return order
  }
  return nameOf(a).localeCompare(nameOf(b))
}
