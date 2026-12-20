import { useState } from 'react'
import { useAnswer, useAnswerInParts } from '@/build/answers'
import { colourOf, type Spend } from '@/domain/game'
import type { TreeOption } from '@/engine/types'

const PARTS = 5
export const REACH = 5

/** The nodes within reach with one kind of point. While PoB2 measures again, the last list stays. */
export function useNearNodes(spend: Spend) {
  const isAscendancy = spend === 'ascendancy'
  const colour = colourOf(spend)
  const near = useAnswerInParts('near', { points: REACH, ...(colour && { colour }) }, PARTS, {
    enabled: !isAscendancy,
  })
  const ascendancy = useAnswer('ascendancy', {}, { enabled: isAscendancy })
  const list = isAscendancy
    ? ascendancy.data?.near
    : near.isDone
      ? near.answers.flatMap((answer) => answer.near)
      : undefined
  const [last, setLast] = useState<TreeOption[]>()
  if (list && JSON.stringify(list) !== JSON.stringify(last)) setLast(list)
  return {
    nodes: list ?? last,
    isDone: !!list,
    percent: isAscendancy ? 0 : near.percent,
    error: isAscendancy ? ascendancy.error?.message : near.error,
  }
}
