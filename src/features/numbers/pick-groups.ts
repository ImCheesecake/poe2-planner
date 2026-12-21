import { groupName, type Names } from '@/domain/names'
import { parseId, type NumberInfo, type SkillNumbers, type Values } from '@/domain/numbers'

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
  main: string
  /** The numbers of the character, and the ones PoB2's sidebar shows. */
  you: Values
  shown: string[]
  /** Every number of the Calcs tab, or else PoB2's sidebar for the main skill and the damage of the others. */
  isAll: boolean
  /** Shown however short the list is. */
  picked: string[]
  matches?: (text: string) => boolean
}

/** What you can pick: each part of each skill, then PoB2's sections for the character. Only numbers the build has. */
export function pickGroups(choices: Choices): PickGroup[] {
  const { names, skills, main, you, shown, isAll, picked, matches } = choices
  const order = new Map(names.catalogue.map((info, index) => [info.key, index]))
  const rank = (id: string) => {
    const { key, minion } = parseId(id)
    return (order.get(key) ?? 0) + (minion ? order.size : 0)
  }
  const isLong = isAll || !!matches
  const shows = (id: string, info: NumberInfo | undefined, inSidebar: string[]) =>
    !!info &&
    (matches
      ? matches(names.sayName(id))
      : isAll || inSidebar.includes(id) || !!info.derived || picked.includes(id))
  const idsOf = (part: SkillNumbers) =>
    Object.keys(part.now)
      .filter((id) => shows(id, names.infoOf(id), part.shown))
      .toSorted((a, b) => rank(a) - rank(b))

  const ofSkills = skills
    .filter((part) => isLong || part.skill === main)
    .map((part) => ({
      title: groupName(part),
      about: part.skill,
      values: part.now,
      ids: idsOf(part),
    }))
  const others = isLong ? [] : skills.filter((part) => part.skill !== main)
  const ofOthers = {
    title: 'Your other skills',
    values: Object.assign({}, ...others.map((part) => part.now)) as Values,
    ids: others.flatMap((part) =>
      Object.keys(part.now).filter(
        (id) => (parseId(id).key === 'damage' && part.now[id] !== 0) || picked.includes(id)
      )
    ),
  }
  const sections = new Map<string, string[]>()
  for (const info of names.catalogue)
    if (info.of === 'you' && info.key in you && shows(info.key, info, shown)) {
      const title = info.section || 'Other numbers'
      sections.set(title, [...(sections.get(title) ?? []), info.key])
    }
  const ofYou = [...sections].map(([title, ids]) => ({ title, ids, values: you }))
  return [...ofSkills, ofOthers, ...ofYou].filter(({ ids }) => ids.length)
}
