import type { NumberInfo, Per, Sidebar, SkillNumbers, SkillPart, Values } from '@/domain/numbers'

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
  /** Other parts of skills whose numbers are wanted too. */
  also?: SkillPart[]
  /** PoB2's choice of enemy, like Boss. */
  enemy?: string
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
  /** The skill the numbers start with: the build's main skill if it does damage, else the one with the most supports. */
  main: string
  /** Its part the build names. */
  mainPart?: number
  /** Whether the build names it: the code, or the settings of an import. */
  mainChosen: boolean
  set: number
  enemy: string
  items: Record<string, WornItem>
  skills: OwnSkill[]
  /** Every number PoB2 shows, with its name and way of writing. */
  numbers: NumberInfo[]
  /** The boxes its PoB2 settings tick that the build reads, by PoB2's names. */
  ticked: string[]
}

export interface TreeAnswer {
  art: [x: number, y: number]
  /** PoB2's names of the nodes' icons. A node has the number of its own, or -1. */
  icons: string[]
  /** PoB2's names of a node's frames when you have it, when it's on your way to a node, and else. */
  frames: [taken: string, planned: string, free: string][]
  nodes: [
    id: number,
    x: number,
    y: number,
    type: number,
    icon: number,
    name: string,
    lines: string[],
    ascendancy: number,
    frames: number,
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
}
/** What a change does: every number that moved, and the ones PoB2's own tooltip would show, in its order. */
export interface Moves {
  diff?: Values
  shown?: string[]
}
export interface Measurement {
  name: string
  without?: Values
  /** How PoB2 counts the damage without it. */
  per?: Per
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
  now: Values
  after: Values
  per: { now: Per; after: Per }
  /** The part of the skill the numbers are about, as its ids begin: "Exsanguinate|1|". */
  prefix: string
  enemy: string
  enemies: { value: string; label: string }[]
  /** The boxes ticked in the character's PoB2 settings, with PoB2's words. */
  ticked: { name: string; label: string; on: boolean }[]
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
  counted: { name: string; on: boolean }[]
  sockets: { id: number; slot: string; item?: string; on?: string }[]
  points: Record<'normal' | 'ascendancy', number> & Partial<Record<PointColour, number>>
  added: number[]
  removed: number[]
  colours: Record<string, number>
  short: Shortage[]
}

export interface Support extends Moves {
  id: string
  name: string
  tier?: number
  lineage?: boolean
  lines: string[]
  on?: boolean
  /** What it does in an empty socket. */
  gives?: Values
  /** The game's lines for what it does that PoB2 can't count. */
  unread?: string[]
  /** The situations it waits for that are on now. */
  when?: string[]
  clash?: string
  waits?: (Wait & Moves & { gives?: number })[]
}
export interface SupportSet extends Moves {
  gems: { id: string; name: string }[]
  waits?: Wait[]
}
export interface TreeOption extends Moves {
  id: number
  name: string
  points: number
  text?: string[]
  choice?: string
  option?: number
}
export interface SkillOption extends Moves {
  id: string
  name: string
  level: number
  tags: string
  text: string
  damage?: number
  minion?: number
  per?: Per
  short?: Shortage[]
  weapons?: string
  /** The weapon set PoB2 counts with when it takes the place of the skill a list is about. */
  set?: number
}
interface Wearable {
  level: number
  tooHigh?: boolean
  short?: Shortage[]
  stops?: { slot: string; name: string }[]
}
export interface Unique extends Wearable, Moves {
  name: string
  base: string
  raw: string
  lines: string[]
  unread: string[]
  version?: { names: string[]; count: number }
}
export interface BaseItem extends Moves {
  name: string
  level: number
  raw: string
  stats: Values
  text?: string[]
  when?: string
  /** Only for jewels: the bases it can be on, the stat, and what that does without the points to the socket. */
  on?: string[]
  add?: string[]
  alone?: Values
}
export interface ItemLine extends Moves {
  text: string
  off: boolean
  unread: boolean
  needed?: Shortage[]
  /** Which of the stats you added this is, counted from one. */
  added?: number
}
export interface MeasuredItem extends Wearable, Moves {
  name: string
  base?: string
  on: string
  type: string
  rarity: string
  slot: string
  instead?: string
  points?: number
  lines: ItemLine[]
  choices: ({ slot: string; worn?: string; points?: number } & Moves)[]
  short: Shortage[]
}
export interface ItemStat extends Moves {
  text: string
  level: number
  off: number[]
  add: string[]
}
export interface NodeWorth extends Moves {
  points: number
  blocked?: boolean
}

type ItemQuestion = { slot?: string; text?: string; off?: number[]; add?: string[] }

export interface Operations {
  me: [object, Me]
  tree: [object, TreeAnswer]
  try: [Measured, Numbers]
  numbers: [Measured, { skills: SkillNumbers[]; you: Sidebar }]
  sockets: [Measured & { on: string }, { sockets: Support[] }]
  supports: [Measured & InParts & { on: string; out?: string }, { supports: Support[] }]
  best: [
    Measured & InParts & { on: string; size: number; tier: number; lineage?: true; by?: string },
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
