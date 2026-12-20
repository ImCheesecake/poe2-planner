import type { Diff, Stats } from '@/domain/stats'

/** The questions PoB2 answers, and its answers. engine/trial.lua has a function for each one. */

/** A requirement that isn't met: what it is, what you have, what it needs. */
export type Shortage = [name: string, has: number, needs: number]
export type Rarity = 'normal' | 'magic' | 'rare' | 'unique'
export type PointColour = 'red' | 'green' | 'blue'

export type Change =
  | { kind: 'support'; skill: string; out?: string; put?: string; needs?: string[] }
  | { kind: 'skill'; gem: string; instead?: string }
  | { kind: 'item'; slot: string; text?: string; off: number[]; add: string[] }
  | { kind: 'take'; id: number; colour?: PointColour; option?: number }
  | { kind: 'refund'; id: number }

/** What the numbers are about, and the changes they are measured with. */
export interface Measured {
  skill: string
  set: number
  assume: true
  act?: number
  when?: string[]
  skip?: string[]
  which?: Record<string, number>
  changes: Change[]
}
interface InParts {
  part: number
  parts: number
}

export interface WornItem {
  name: string
  base: string
  /** The base without the words of a magic item, for its picture. */
  on: string
  rarity: Rarity
  req: string
  props: string[]
  grants: string[]
  implicit: string[]
  runeMods: string[]
  mods: string[]
  runes: string[]
  free: number
}
export interface OwnSkill {
  name: string
  text: string
  level: number
  /** Empty sockets. A PoB code doesn't say how many there are. */
  free?: number
  gems: { id: string; name: string; support?: boolean }[]
}
export interface Me {
  class: string
  ascendancy: string
  level: number
  main: string
  set: number
  enemy: string
  items: Record<string, WornItem>
  skills: OwnSkill[]
}

type Rect = [x: number, y: number, width: number, height: number]
export interface TreeAnswer {
  art: [x: number, y: number]
  icons: Rect[]
  frames: Record<string, Rect>
  nodes: [
    id: number,
    x: number,
    y: number,
    type: number,
    icon: number,
    name: string,
    lines: string[],
    ascendancy: number,
  ][]
  links: [from: number, to: number, radius?: number, centreX?: number, centreY?: number][]
  /** 0 for a normal point, or else the weapon set it counts with. */
  taken: Record<string, number>
}

export interface SkillGroup {
  name: string
  level: number
  hits: boolean
  supports: { id: string; name: string }[]
  /** The second copy, when an item brings a skill you already have. */
  spare?: boolean
  new?: boolean
}
export interface Wait {
  name: string
  damage?: number
  worth: [damage: number, survival: number]
}
export interface Measurement {
  name: string
  without?: Stats
  error?: string
  waits?: Wait[]
  loses?: string[]
  stops?: { slot: string; name: string }[]
  /** The item that was in the slot. */
  old?: string
  unread?: number
  added?: number[]
  removed?: number[]
  points?: number
  attributes?: number
  colour?: PointColour
}
export interface Numbers {
  now: Stats
  after: Stats
  act: number
  set: number
  sets: number
  charms: number
  /** The numbers are about one minion of the skill. */
  minion?: boolean
  /** Nothing here does damage, so it isn't PoB2 that misses a number. */
  missing?: boolean
  changes: Measurement[]
  groups: SkillGroup[]
  parts?: { id: number; name: string }[]
  counted: { name: string; on: boolean }[]
  sockets: { id: number; slot: string; item?: string; on?: string }[]
  points: Record<'normal' | 'ascendancy', number> & Partial<Record<PointColour, number>>
  added: number[]
  removed: number[]
  colours: Record<string, number>
  short: Shortage[]
}

export interface Support {
  id: string
  name: string
  tier?: number
  lineage?: boolean
  lines: string[]
  on?: boolean
  diff?: Diff
  /** What it does in an empty socket. */
  gives?: Diff
  alone: [damage: number, survival: number] | []
  /** The damage it has that PoB2 can't count. */
  misses?: boolean
  clash?: string
  waits?: (Wait & { diff: Diff; gives?: number })[]
}
export interface SupportSet {
  gems: { id: string; name: string }[]
  diff: Diff
  waits?: Wait[]
}
export interface TreeOption {
  id: number
  name: string
  points: number
  diff: Diff
  text?: string[]
  choice?: string
  option?: number
}
export interface SkillOption {
  id: string
  name: string
  level: number
  tags: string
  text: string
  diff?: Diff
  damage?: number
  minion?: number
  per?: 'hit' | 'second'
  short?: Shortage[]
  weapons?: string
}
interface Wearable {
  level: number
  tooHigh?: boolean
  short?: Shortage[]
  stops?: { slot: string; name: string }[]
}
export interface Unique extends Wearable {
  name: string
  base: string
  raw: string
  lines: string[]
  unread: string[]
  diff?: Diff
  version?: { names: string[]; count: number }
}
export interface BaseItem {
  name: string
  level: number
  raw: string
  stats: Stats
  diff: Diff
  text?: string[]
  when?: string
  /** Only for jewels: the bases it can be on, the stat, and what that does without the points to the socket. */
  on?: string[]
  add?: string[]
  alone?: Diff
}
export interface ItemLine {
  text: string
  diff: Diff
  off: boolean
  unread: boolean
  needed?: Shortage[]
  /** Which of the stats you added this is, counted from one. */
  added?: number
}
export interface MeasuredItem extends Wearable {
  name: string
  base?: string
  on: string
  type: string
  rarity: string
  slot: string
  instead?: string
  points?: number
  diff: Diff
  lines: ItemLine[]
  choices: { slot: string; worn?: string; points?: number; diff: Diff }[]
  short: Shortage[]
}
export interface ItemStat {
  text: string
  level: number
  off: number[]
  add: string[]
  diff: Diff
}
export interface NodeWorth {
  points: number
  worth?: [number, number]
  diff: Diff
  blocked?: boolean
}

type ItemQuestion = { slot?: string; text?: string; off?: number[]; add?: string[] }

export interface Operations {
  me: [object, Me]
  tree: [object, TreeAnswer]
  try: [Measured, Numbers]
  sockets: [Measured & { on: string }, { sockets: (Support & { diff: Diff })[] }]
  supports: [Measured & InParts & { on: string; out?: string }, { supports: Support[] }]
  best: [
    Measured & InParts & { on: string; size: number; tier: number; lineage?: true },
    { best?: SupportSet[] },
  ]
  others: [Measured & InParts & { on?: string }, { skills?: SkillOption[]; rest?: SkillOption[] }]
  near: [Measured & InParts & { points: number; colour?: PointColour }, { near: TreeOption[] }]
  ascendancy: [Measured, { near: TreeOption[] }]
  node: [Measured & { id: number; colour?: PointColour }, NodeWorth]
  item: [Measured & ItemQuestion, MeasuredItem]
  look: [Measured & ItemQuestion & { slot: string; all: true }, { look: ItemStat[] }]
  uniques: [
    Measured & InParts & { slot: string },
    { uniques: Unique[]; loses: string[]; next?: string },
  ]
  bases: [Measured & { slot: string }, { bases: BaseItem[]; points?: number }]
}
export type Operation = keyof Operations
export type Asked<O extends Operation> = Operations[O][0]
export type Answer<O extends Operation> = Operations[O][1]
/** What a question adds to what it is measured with. */
export type Details<O extends Operation> = Omit<Asked<O>, keyof Measured | keyof InParts>
