import { useBuild } from '@/build/build'
import { damageOfSkills, limitsOf, othersOf, survivalOf } from '@/domain/sheet'
import { skillsToSay } from './skills-to-say'

/** Your character as it is and with what you test, or nothing while PoB2 opens it. */
export function useSheet() {
  const build = useBuild()
  const { numbers, skills, before, names, picked } = build
  if (!numbers) return null
  const both = { now: numbers.now, after: numbers.after, names }
  const said = skillsToSay(build)
  const isSaid = ({ skill }: { skill: string }) => said.has(skill)
  const limits = limitsOf(both, numbers.caps)
  const survival = survivalOf(both)
  const damage =
    skills && before && damageOfSkills(before.filter(isSaid), skills.filter(isSaid), names)
  const all = {
    now: Object.assign({}, both.now, ...(before ?? []).map((part) => part.now)),
    after: Object.assign({}, both.after, ...(skills ?? []).map((part) => part.now)),
    names,
  }
  const shown = [...limits, ...survival, ...(damage ?? []).flatMap(({ rows }) => rows)]
  const others = damage ? othersOf(picked, new Set(shown.map(({ id }) => id)), all) : []
  return { limits, survival, damage, others }
}
