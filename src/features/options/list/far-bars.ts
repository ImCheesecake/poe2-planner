import { valuesNow } from '@/build/answers'
import { useBuild } from '@/build/build'
import { isBeyond, prefixOf, skillPartsOf } from '@/domain/numbers'
import { writeLongTime } from '@/domain/times'
import { listed } from '@/domain/words'
import type { Moves } from '@/engine/types'
import { useShownColumns } from './list'

/** The bars of the parts with columns that take longer than their reach to fill, before and after every row. */
export function useFarBars(rows: Moves[]) {
  const build = useBuild()
  const { names } = build
  const { columns } = useShownColumns()
  const values = valuesNow(build)
  const parts = skillPartsOf(columns).map(prefixOf)
  const far = Object.keys(values).filter(
    (id) =>
      parts.some((part) => id.startsWith(part)) &&
      isBeyond(names.infoOf(id), values[id]) &&
      !rows.some(({ diff }) => diff && id in diff)
  )
  const bars = [
    ...new Set(far.map((id) => names.infoOf(id)?.bar).filter((bar) => bar !== undefined)),
  ]
  return { bars, reach: names.infoOf(far[0] ?? '')?.reach }
}

/** "The freeze and heavy stun bars take longer than 1 minute to fill here, so they have no column." */
export function sayFarBars({ bars, reach }: ReturnType<typeof useFarBars>) {
  if (!bars.length || !reach) return ''
  const isOne = bars.length === 1
  const what = `The ${listed(bars.map((bar) => bar.toLowerCase()))} bar${isOne ? ' takes' : 's take'}`
  return `${what} longer than ${writeLongTime(reach)} to fill here, so ${isOne ? 'it has' : 'they have'} no column.`
}
