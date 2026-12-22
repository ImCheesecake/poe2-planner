import type { OwnSkill } from '@/engine/types'

/** The skills that hold supports, or without any, all of them. The rest is mostly what a weapon brings. */
export function skillsInUse(skills: OwnSkill[]) {
  const used = skills.filter(({ gems }) => gems.length)
  return used.length ? used : skills
}
