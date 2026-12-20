import { useBuild } from '@/build/build'
import { measurableSkills } from '@/build/skills'
import { openPlace } from '@/features/options/open-place'
import { changePlan } from '@/stores/plans'

/** The supports of a skill that does damage itself are about its own damage, so the numbers follow. */
export function useOpenSupports() {
  const build = useBuild()
  return (skill: string, socket?: string) => {
    const measured = measurableSkills(build).find(({ name }) => name === skill)
    if (measured) changePlan(build.character.id, { skill: measured.own })
    openPlace({ kind: 'supports', skill, socket })
  }
}
