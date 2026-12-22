import {
  isSamePart,
  parseId,
  prefixOf,
  type NumberInfo,
  type PartNames,
  type Sidebar,
} from './numbers'
import { lowerFirst, upperFirst } from './words'

/** PoB2 writes names in title case. Words with more capitals, like DPS and AoE, stay as they are. */
export const sentenceCase = (name: string) =>
  name
    .split(' ')
    .map((word, index) => (index > 0 && /^[A-Z][^A-Z]*$/.test(word) ? word.toLowerCase() : word))
    .join(' ')

export interface Named {
  /** The part of a skill it is about, as a heading over its columns. */
  group?: string
  name: string
}
export interface Names {
  /** Every number PoB2 has, in the order of its sidebar and Calcs tab. */
  catalogue: NumberInfo[]
  infoOf: (id: string) => NumberInfo | undefined
  nameOf: (id: string) => Named
  /** One line, like "Bonestorm, explosion: damage a second". Without the skill when the line is about that skill. */
  sayName: (id: string, about?: string) => string
  /** Like sayName, but of the skill it is about it keeps the part: "Explosion: damage a second". */
  sayPart: (id: string, about: string) => string
  /** The heading over the numbers of a part, of the skill a list is about only the part: "Explosion". */
  headOf: (id: string, about?: string) => string | undefined
  /** The order of PoB2's sidebar and Calcs tab, a minion's numbers after yours. */
  byCatalogue: (a: string, b: string) => number
  /**
   * Whose number it is: a part of a skill, its minions apart, or nothing for the character. The damage of a skill that only
   * brings minions is what one of them does, so it is theirs.
   */
  whoseOf: (id: string) => string
}

/** A part is named after its stat set, like "explosion", which PoB2 can call like its skill, or another skill of the group. */
export const groupName = ({ skill, partName }: Pick<PartNames, 'skill' | 'partName'>) =>
  partName && partName.toLowerCase() !== skill.toLowerCase() ? `${skill}, ${partName}` : skill

/** The names of every number, from PoB2's catalogue and what its sidebar says about each skill and the character. */
export function namesFrom(catalogue: NumberInfo[], skills: PartNames[], you?: Sidebar): Names {
  const byKey = new Map(catalogue.map((info) => [info.key, info]))
  const infoOf = (id: string) => byKey.get(parseId(id).key)
  const nameOf = (id: string): Named => {
    const { key, skill, minion } = parseId(id)
    const own = skill && skills.find((each) => isSamePart(each, skill))
    // The names for a skill follow its kind, a spell or an attack. Its minions are of their own kind.
    const plain =
      (!minion && (skill ? own?.names[key] : you?.names[key])) || (byKey.get(key)?.name ?? key)
    const name =
      key === 'damage' && own
        ? `${own.minion ? 'Minion damage' : 'Damage'} a ${own.per}`
        : sentenceCase(plain)
    if (!skill) return { name }
    return {
      group: own ? groupName(own) : skill.skill,
      name: minion ? `Minion ${lowerFirst(name)}` : name,
    }
  }
  const sayName = (id: string, about?: string) => {
    const { group, name } = nameOf(id)
    if (!group || parseId(id).skill?.skill === about) return name
    return `${group}: ${lowerFirst(name)}`
  }
  const partIn = (id: string, about?: string) => {
    const { skill } = parseId(id)
    const own = skill && skills.find((each) => isSamePart(each, skill))
    return own && own.skill === about && groupName(own) !== own.skill
      ? upperFirst(own.partName!)
      : undefined
  }
  const sayPart = (id: string, about: string) => {
    const part = partIn(id, about)
    return part ? `${part}: ${lowerFirst(nameOf(id).name)}` : sayName(id, about)
  }
  const headOf = (id: string, about?: string) => partIn(id, about) ?? nameOf(id).group
  const order = new Map(catalogue.map((info, index) => [info.key, index]))
  const rank = (id: string) => {
    const { key, minion } = parseId(id)
    return (order.get(key) ?? 0) + (minion ? order.size : 0)
  }
  const byCatalogue = (a: string, b: string) => rank(a) - rank(b)
  const whoseOf = (id: string) => {
    const { key, skill, minion } = parseId(id)
    if (!skill) return ''
    const isMinions =
      minion || (key === 'damage' && skills.find((each) => isSamePart(each, skill))?.minion)
    return prefixOf(skill) + (isMinions ? 'minion:' : '')
  }
  return { catalogue, infoOf, nameOf, sayName, sayPart, headOf, byCatalogue, whoseOf }
}

/** The numbers of one part of a skill side by side, in the order their parts first come. */
export function inGroups(ids: string[], names: Names) {
  const groups = new Map<string | undefined, string[]>()
  for (const id of ids) {
    const { group } = names.nameOf(id)
    groups.set(group, [...(groups.get(group) ?? []), id])
  }
  return [...groups.entries()].map(([group, members]) => ({ group, ids: members }))
}

/** The same numbers, those of one part next to each other, so one heading can stand over them. */
export const byGroup = (ids: string[], names: Names) =>
  inGroups(ids, names).flatMap((group) => group.ids)

/** The numbers with a null between those of two parts, for room between their headings. */
export function spaced(ids: string[], names: Names) {
  const cells: (string | null)[] = []
  for (const [index, group] of inGroups(ids, names).entries()) {
    if (index) cells.push(null)
    cells.push(...group.ids)
  }
  return cells
}
