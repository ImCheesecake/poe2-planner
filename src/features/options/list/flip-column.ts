import { useBuild } from '@/build/build'
import { renamed } from '@/domain/numbers'
import { changePlan } from '@/stores/plans'

/**
 * Puts a number in the lists as a column, or takes it out of them. One of a skill you test in place of yours is kept under
 * yours.
 */
export function useFlipColumn() {
  const { character, plan, main, setup } = useBuild()
  const { extra, hidden = [] } = plan
  return (id: string, isShown: boolean) => {
    const own = renamed(id, main, setup.skill)
    const others = (ids: string[]) => ids.filter((other) => other !== own)
    changePlan(
      character.id,
      isShown
        ? { extra: others(extra), hidden: [...others(hidden), own] }
        : { extra: [...others(extra), own], hidden: others(hidden) }
    )
  }
}
