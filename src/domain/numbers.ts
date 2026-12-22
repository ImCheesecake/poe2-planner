import { writeLongTime } from './times'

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
  /** Beyond this, before and after a change, it says nothing about a fight, like a bar that takes over a minute to fill. */
  reach?: number
  /** What a bar that never fills counts as in a change, so one that stops or starts filling is a difference. */
  forever?: number
  /** The bar a time is about, like Freeze. */
  bar?: string
  /** A share of a pool, like unreserved spirit in %: the number it is a share of, and the pool. */
  share?: { of: string; pool: string }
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
/** How a part of a skill names its numbers: after its stat set, its damage as a hit or a second, and as its sidebar does. */
export interface PartNames extends SkillPart {
  partName?: string
  per: Per
  /** Its damage is what one of its minions does, as PoB2 counts a skill that only brings minions. */
  minion?: boolean
  names: Record<string, string>
}
/** A part of a skill as PoB2 measures it. */
export interface SkillNumbers extends PartNames, Sidebar {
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
export const doesDamage = (part: SkillNumbers) => !!part.now[`${prefixOf(part)}damage`]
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

/**
 * A number of skill B, which takes the place of skill M, under the id it is kept by: B's first part stands for M, and B's
 * other parts are B's own.
 */
export const keptAs = (id: string, test: string, own: string) =>
  parseId(id).skill?.part === 1 ? renamed(id, test, own) : id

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

const amountOf = (info: NumberInfo, value: number) =>
  (info.unit === 's' && writeLongTime(value)) || digitsOf(info, value) + unitOf(info)

export const writeValue = (info: NumberInfo, value: number) => amountOf(info, scaled(info, value))

export interface Change {
  text: string
  tone?: 'better' | 'worse'
}
/** A change as it is shown. The text is empty when it rounds to nothing. */
export function writeChange(info: NumberInfo, value = 0): Change {
  const { forever } = info
  if (forever && Math.abs(value) > forever / 2)
    return value > 0
      ? { text: 'never', tone: 'worse' }
      : { text: writeValue(info, value + forever), tone: 'better' }
  const size = Math.abs(scaledChange(info, value))
  if (!/[1-9]/.test(digitsOf(info, size))) return { text: '' }
  const text = (value > 0 ? '+' : '-') + amountOf(info, size)
  if (!info.better) return { text }
  return { text, tone: value > 0 === (info.better === 'up') ? 'better' : 'worse' }
}

export const isBeyond = (info: NumberInfo | undefined, value = 0) =>
  !!info?.reach && value > info.reach

/** A crit multiplier says nothing about hits that can't crit, before or after. */
const isDeadCrit = (id: string, after: Values, before: Values) => {
  const prefix = /^(.*)CritMultiplier$/.exec(id)?.[1]
  return prefix !== undefined && (!after[`${prefix}CritChance`] || !before[`${prefix}CritChance`])
}
const partOf = (id: string) => {
  const { skill } = parseId(id)
  return skill && prefixOf(skill)
}
/** The bars that fill in one and never in the other, for the parts of skills both have. */
const barsThatStop = (
  filled: Values,
  never: Values,
  infoOf: ((id: string) => NumberInfo | undefined) | undefined,
  sign: 1 | -1
): Values => {
  const parts = new Set(Object.keys(never).map(partOf))
  return Object.fromEntries(
    Object.entries(filled).flatMap(([id, value]) => {
      const info = infoOf?.(id)
      const isStop =
        info?.forever && !(id in never) && !isBeyond(info, value) && parts.has(partOf(id))
      return isStop ? [[id, sign * (info.forever! - value)]] : []
    })
  )
}
/**
 * After minus before, as engine/numbers.lua works it out for a change. A number that is gone is no loss of it: the skill or
 * the item went. A new one counts from nothing, apart from one that is never without a value. One beyond its reach before
 * and after did not move. A bar a fight can fill that stops or starts filling moved to or from forever.
 */
export const subtract = (
  after: Values,
  before: Values,
  infoOf?: (id: string) => NumberInfo | undefined
): Values => ({
  ...Object.fromEntries(
    Object.entries(after)
      .filter(([id]) => id in before || !infoOf?.(id)?.never)
      .filter(
        ([id, value]) => !isBeyond(infoOf?.(id), value) || !isBeyond(infoOf?.(id), before[id])
      )
      .filter(([id]) => !isDeadCrit(id, after, before))
      .map(([id, value]) => [id, value - (before[id] ?? 0)])
  ),
  ...barsThatStop(before, after, infoOf, 1),
  ...barsThatStop(after, before, infoOf, -1),
})
/** One hit is no difference from damage a second, so a change of what PoB2 counts leaves the damage out. */
export const sameKind = (diff: Values, damage: string, before: Per, after: Per): Values =>
  before === after ? diff : Object.fromEntries(Object.entries(diff).filter(([id]) => id !== damage))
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
