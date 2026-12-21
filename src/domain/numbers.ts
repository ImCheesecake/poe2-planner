/**
 * Every number PoB2 shows for a build, by id: "Key" for the character, "Skill|part|Key" for a part of a skill, and
 * "Skill|part|minion:Key" for one of its minions. The names, sections and ways of writing come from PoB2 (engine/numbers.lua).
 */
export type Values = Record<string, number>
export type Per = 'hit' | 'second'

export interface NumberInfo {
  key: string
  name: string
  /** The section of PoB2's Calcs tab. */
  section: string
  column?: string
  of: 'skill' | 'you'
  digits: number
  unit?: string
  /** pc: a share, written as a percentage. mod: a factor, written as what it adds. */
  scale?: 'pc' | 'mod'
  /** Only PoB2's sidebar says which way is better. */
  better?: 'up' | 'down'
  tone?: 'fire' | 'cold' | 'lightning' | 'chaos'
  /** PoB2's sidebar shows it. */
  sidebar?: boolean
  /** Worked out here from PoB2's numbers. */
  derived?: boolean
  /** Without a value it never happens, like a bar that never fills: that is no number to compare. */
  never?: boolean
}

export interface SkillPart {
  skill: string
  part: number
}
/** The numbers PoB2's sidebar shows, and the names it shows them by where those differ, like Cast Rate for a spell. */
export interface Sidebar {
  shown: string[]
  names: Record<string, string>
}
/** A part of a skill as PoB2 measures it. */
export interface SkillNumbers extends SkillPart, Sidebar {
  partName?: string
  per: Per
  now: Values
}

const ID = /^(.+)\|(\d+)\|(minion:)?(.+)$/
export interface ParsedId {
  key: string
  skill?: SkillPart
  minion?: boolean
}
export function parseId(id: string): ParsedId {
  const found = ID.exec(id)
  if (!found) return { key: id }
  const [, skill = '', part = '1', minion, key = ''] = found
  return { key, skill: { skill, part: Number(part) }, minion: !!minion }
}
export const prefixOf = ({ skill, part }: SkillPart) => `${skill}|${part}|`
export const isSamePart = (a?: SkillPart, b?: SkillPart) =>
  !!a && !!b && a.skill === b.skill && a.part === b.part

/** The parts of skills the ids are about, each once, in their order. */
export function skillPartsOf(ids: string[]): SkillPart[] {
  const found: SkillPart[] = []
  for (const id of ids) {
    const { skill } = parseId(id)
    if (skill && !found.some((each) => isSamePart(each, skill))) found.push(skill)
  }
  return found
}

/** A number that skill M had now belongs to skill B once B takes its place. */
export function renamed(id: string, from: string, to: string) {
  if (from === to || !id.startsWith(from)) return id
  const { key, skill, minion } = parseId(id)
  if (skill?.skill !== from) return id
  return `${to}|1|${minion ? 'minion:' : ''}${key}`
}

/** The numbers of skill M under the ids of skill B, which takes its place. */
export const followed = (values: Values, from: string, to: string): Values =>
  from === to
    ? values
    : Object.fromEntries(
        Object.entries(values).map(([id, value]) => [renamed(id, from, to), value])
      )

const scaled = (info: NumberInfo, value: number) =>
  info.scale === 'pc' ? value * 100 : info.scale === 'mod' ? value * 100 - 100 : value
/** A difference of a factor is written as the difference of what it adds. */
const scaledChange = (info: NumberInfo, value: number) => (info.scale ? value * 100 : value)
const unitOf = ({ unit }: NumberInfo) => (!unit ? '' : unit === '%' ? '%' : ` ${unit}`)
const digitsOf = (info: NumberInfo, value: number) =>
  value.toLocaleString('en-US', {
    minimumFractionDigits: info.digits,
    maximumFractionDigits: info.digits,
  })

export const writeValue = (info: NumberInfo, value: number) =>
  digitsOf(info, scaled(info, value)) + unitOf(info)

export interface Change {
  text: string
  tone?: 'better' | 'worse'
}
/** A change as it is shown. The text is empty when it rounds to nothing. */
export function writeChange(info: NumberInfo, value = 0): Change {
  const digits = digitsOf(info, Math.abs(scaledChange(info, value)))
  if (!/[1-9]/.test(digits)) return { text: '' }
  const text = (value > 0 ? '+' : '-') + digits + unitOf(info)
  if (!info.better) return { text }
  return { text, tone: value > 0 === (info.better === 'up') ? 'better' : 'worse' }
}

/**
 * After minus before. A number that is gone is no loss of it: the skill or the item went. A new one counts from nothing,
 * apart from one that is never without a value.
 */
export const subtract = (
  after: Values,
  before: Values,
  isNever?: (id: string) => boolean
): Values =>
  Object.fromEntries(
    Object.entries(after)
      .filter(([id]) => id in before || !isNever?.(id))
      .map(([id, value]) => [id, value - (before[id] ?? 0)])
  )
export const add = (values: Values, diff: Values = {}): Values => ({
  ...values,
  ...Object.fromEntries(Object.entries(diff).map(([id, value]) => [id, (values[id] ?? 0) + value])),
})

/** Best first by one number, by the way PoB2 says is better, or else the biggest. */
export const byChange =
  (id: string, info?: NumberInfo) =>
  <T extends { diff?: Values }>(a: T, b: T) => {
    const order = (b.diff?.[id] ?? 0) - (a.diff?.[id] ?? 0)
    return info?.better === 'down' ? -order : order
  }

/** The numbers of a skill under the ids of the part of a skill it takes the place of. */
export const moveOnto = (diff: Values = {}, from: string, onto: SkillPart): Values =>
  Object.fromEntries(
    Object.entries(diff).map(([id, value]) => {
      const { key, skill, minion } = parseId(id)
      return [
        skill?.skill === from ? `${prefixOf(onto)}${minion ? 'minion:' : ''}${key}` : id,
        value,
      ]
    })
  )
