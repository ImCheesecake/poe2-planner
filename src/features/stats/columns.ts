import {
  differenceOf,
  nameOfDamage,
  STATS,
  writeStat,
  type Diff,
  type Stat,
  type Stats,
} from '@/domain/stats'

export interface Column {
  stat: Stat
  name: string
  /** In digits, with room for the bigger text of damage and survival. */
  width: number
  isKey: boolean
}

/** A name takes two lines at most, cut where that is narrowest. */
function widthInTwoLines(name: string) {
  const words = name.split(' ')
  const widths = words.map((_, index) =>
    Math.max(words.slice(0, index + 1).join(' ').length, words.slice(index + 1).join(' ').length)
  )
  return Math.min(...widths)
}
/** Room for +100, on a stat you have little of. */
const LEAST_WIDTH = 3.6
/** A letter of a name is a bit narrower than a digit. */
const LETTER = 0.97
const KEY = 1.15
const widthFor = (name: string, texts: string[], isKey: boolean) =>
  Math.round(
    Math.max(
      LEAST_WIDTH,
      widthInTwoLines(name) * LETTER,
      ...texts.map((text) => text.length + 0.5)
    ) *
      (isKey ? KEY : 1) *
      10
  ) / 10

/** Follows what you have and what you test, never what you point at: the table stays still under the mouse. */
export function columnsFor(now: Stats, after: Stats, diffs: Diff[]): Column[] {
  const isShown = ({ key, onlyWhenChanged }: Stat) =>
    onlyWhenChanged
      ? diffs.some((diff) => differenceOf(diff, key).text)
      : now[key] || after[key] || key.endsWith('Resist')
  return (STATS as readonly Stat[]).filter(isShown).map((stat) => {
    const name = stat.key === 'damage' ? nameOfDamage(now.per) : (stat.short ?? stat.name)
    const texts = [
      ...[now, after].map((stats) => writeStat(stat, stats)),
      ...diffs.map((diff) => differenceOf(diff, stat.key).text),
    ]
    const isKey = stat.key === 'damage' || stat.key === 'TotalEHP'
    return { stat, name, isKey, width: widthFor(name, texts, isKey) }
  })
}
