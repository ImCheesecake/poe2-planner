import { groupName, type Names } from '@/domain/names'
import {
  doesDamage,
  skillPartsOf,
  isSamePart,
  type NumberInfo,
  type SkillNumbers,
  type Values,
} from '@/domain/numbers'

export interface PickGroup {
  title: string
  ids: string[]
  values: Values
  /** The skill all of them are of, which their names leave out. */
  about?: string
}
interface Choices {
  names: Names
  skills: SkillNumbers[]
  /** The numbers of the character, and the ones PoB2's sidebar shows. */
  you: Values
  shown: string[]
  /** Every number of the Calcs tab, or else those of PoB2's sidebar. */
  isAll: boolean
  /** Shown however short the list is. */
  picked: string[]
  matches?: (text: string) => boolean
}

/** What you can pick: PoB2's sections for the character, then each part of each skill. Only numbers the build has. */
export function pickGroups(choices: Choices): PickGroup[] {
  const { names, skills, you, shown, isAll, picked, matches } = choices
  const isLong = isAll || !!matches
  const shows = (id: string, info: NumberInfo | undefined, inSidebar: string[]) =>
    !!info &&
    (matches
      ? matches(names.sayName(id))
      : isAll || inSidebar.includes(id) || !!info.derived || picked.includes(id))
  const idsOf = (part: SkillNumbers) =>
    Object.keys(part.now)
      .filter((id) => shows(id, names.infoOf(id), part.shown))
      .toSorted(names.byCatalogue)

  // A skill a support brings along can do nothing here, like the Living Bolts of Living Lightning II.
  const pickedParts = skillPartsOf(picked)
  const isWorthShowing = (part: SkillNumbers) =>
    doesDamage(part) ||
    pickedParts.some((each) => isSamePart(each, part)) ||
    !skills.some((each) => each.skill === part.skill && doesDamage(each))
  const ofSkills = skills
    .filter((part) => isLong || isWorthShowing(part))
    .map((part) => ({
      title: groupName(part),
      about: part.skill,
      values: part.now,
      ids: idsOf(part),
    }))
  const sections = new Map<string, string[]>()
  for (const info of names.catalogue)
    if (info.of === 'you' && info.key in you && shows(info.key, info, shown)) {
      const title = info.section || 'Other numbers'
      sections.set(title, [...(sections.get(title) ?? []), info.key])
    }
  const ofYou = [...sections].map(([title, ids]) => ({ title, ids, values: you }))
  return [...ofYou, ...ofSkills].filter(({ ids }) => ids.length)
}
