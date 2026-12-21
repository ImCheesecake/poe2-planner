import { useBuild } from '@/build/build'
import { renamed } from '@/domain/numbers'
import { changePlan } from '@/stores/plans'

/** Adds a number of the lists' own, or takes it away. One of a skill you test in place of yours is kept under yours. */
export function useFlipExtra() {
  const { character, plan, extra, main, setup } = useBuild()
  return (id: string) => {
    const index = extra.indexOf(id)
    changePlan(character.id, {
      extra:
        index < 0
          ? [...plan.extra, renamed(id, main, setup.skill)]
          : plan.extra.toSpliced(index, 1),
    })
  }
}
