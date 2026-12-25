import type { Caps } from '@/domain/limits'
import type {
  NumberInfo,
  PartNames,
  Per,
  Sidebar,
  SkillNumbers,
  SkillPart,
  Values,
} from '@/domain/numbers'
import type {
  BaseItem,
  Blank,
  ItemQuestion,
  MeasuredItem,
  Rolls,
  Unique,
  WornWorth,
} from './item-answers'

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
  /** The words of its gem, like spell and cold, and the weapons it asks for. */
  tags?: string[]
  weapons?: string
  /** Whether it does damage, and the part of it PoB2 has chosen. */
  hits?: boolean
  part: number
  gems: { id: string; name: string; support?: boolean }[]
}
export interface Me {
  class: string
  ascendancy: string
  level: number
  /** A skill for PoB2 to measure first, when none is picked. */
  main: string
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
  /** The middle of the picture behind your ascendancy, once you have one. */
  art?: [x: number, y: number]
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
  /** The acts its level and its quest rewards fit, when those differ and the build doesn't say which it is. */
  actGuess?: { level: number; rewards: number }
  set: number
  sets: number
  charms: number
  /** The numbers are about one minion of the skill. */
  minion?: boolean
  /** How the part the numbers are about names them, before every part is measured. */
  main?: PartNames
  /** Nothing here does damage, so it isn't PoB2 that misses a number. */
  missing?: boolean
  changes: Measurement[]
  groups: SkillGroup[]
  counted: { name: string; on: boolean }[]
  sockets: { id: number; slot: string; item?: string; on?: string }[]
  /** The most each resistance can be. */
  caps: Caps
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
  short?: Shortage[]
  waits?: (Wait & Moves & { gives?: number })[]
}
export interface SupportSet extends Moves {
  gems: { id: string; name: string }[]
  short?: Shortage[]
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
export interface NodeWorth extends Moves {
  points: number
  blocked?: boolean
  short?: Shortage[]
  /** The nodes on the way that give an attribute, whose +5 isn't counted. */
  attributes?: number
  /** Its lines PoB2 can't read. */
  unread?: string[]
}

export interface Operations {
  me: [object, Me]
  tree: [object, TreeAnswer]
  try: [Measured, Numbers]
  /** The numbers each ticked box moves. */
  boxes: [Measured, { boxes: { name: string; ids: string[] }[] }]
  numbers: [Measured, { skills: SkillNumbers[]; you: Sidebar }]
  sockets: [Measured & { on: string }, { sockets: Support[] }]
  supports: [Measured & InParts & { on: string; out?: string }, { supports: Support[] }]
  best: [
    Measured & InParts & { on: string; size: number; tier: number; lineage?: true; by?: string },
    { best?: SupportSet[] },
  ]
  others: [Measured & InParts & { on?: string }, { skills?: SkillOption[]; rest?: SkillOption[] }]
  ascendancy: [Measured, { near: TreeOption[] }]
  node: [Measured & { id: number; colour?: PointColour }, NodeWorth]
  nodes: [
    Measured & { ids: number[]; colour?: PointColour },
    { nodes: (NodeWorth & { id: number })[] },
  ]
  worn: [Measured & InParts, { worn: WornWorth[] }]
  item: [Measured & ItemQuestion, MeasuredItem]
  rolls: [Measured & InParts & ItemQuestion & { slot: string }, Rolls]
  blanks: [Measured & { slot: string }, { blanks: Blank[] }]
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
