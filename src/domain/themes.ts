import type { OwnSkill } from '@/engine/types'
import type { Values } from './numbers'
import { skillsInUse } from './skills-in-use'
import type { Matches } from './words'

/** What nodes of the passive tree are about. */
export interface Theme {
  name: string
  matches: Matches
  /** Whether the build has something it is for. */
  isOwn: boolean
}
interface Build {
  skills: OwnSkill[]
  values: Values
}
interface Rule {
  name: string
  words: RegExp
  /** Words of a gem this is about. */
  tags?: string[]
  /** Weapons a gem asks for. */
  weapons?: RegExp
  /** Numbers of the character that say it has some of it. */
  has?: string[]
  isForAll?: boolean
  /** For every skill that hits. */
  isForHits?: boolean
}

/** A line goes with the first of these it matches, so narrow ones come before wide ones. */
const RULES: Rule[] = [
  { name: 'Minions', words: /\b(minions?|companions?)\b/i, tags: ['minion', 'companion'] },
  { name: 'Totems', words: /\btotems?\b/i, tags: ['totem'] },
  { name: 'Traps and hazards', words: /\b(traps?|hazards?)\b/i, tags: ['trap', 'hazard'] },
  { name: 'Grenades', words: /\bgrenades?\b/i, tags: ['grenade'] },
  { name: 'Warcries', words: /\bwarcr(y|ies)\b/i, tags: ['warcry'] },
  { name: 'Curses and marks', words: /\b(curses?d?|marks?)\b/i, tags: ['curse', 'mark'] },
  { name: 'Heralds', words: /\bheralds?\b/i, tags: ['herald'] },
  { name: 'Offerings and remnants', words: /\b(offerings?|remnants?)\b/i, tags: ['remnant'] },
  { name: 'Flasks and charms', words: /\b(flasks?|charms?)\b/i, isForAll: true },
  { name: 'Resistances', words: /^(?!.*enem).*\bresistances?\b/i, isForAll: true },
  { name: 'Movement speed', words: /\bmovement speed\b/i, isForAll: true },
  { name: 'Bows', words: /\b(bows?|arrows?|quivers?)\b/i, weapons: /(?<!cross)bow/i },
  { name: 'Crossbows', words: /\b(crossbows?|bolts?)\b/i, weapons: /crossbow/i },
  { name: 'Spears', words: /\bspears?\b/i, weapons: /spear/i },
  { name: 'Quarterstaves', words: /\bquarterstaves|quarterstaff\b/i, weapons: /quarterstaff/i },
  { name: 'Maces', words: /\bmaces?\b/i, weapons: /mace/i },
  { name: 'Swords', words: /\bswords?\b/i, weapons: /sword/i },
  { name: 'Daggers', words: /\bdaggers?\b/i, weapons: /dagger/i },
  { name: 'Shapeshifting', words: /\b(shapeshift\w*|talismans?)\b/i, tags: ['shapeshift'] },
  { name: 'Shields and block', words: /\b(shields?(?<!energy shield)|block\w*|parr\w+)\b/i },
  { name: 'Critical hits', words: /\bcritical\b/i, isForHits: true },
  { name: 'Cast speed', words: /\bcast speed\b/i, tags: ['spell'] },
  { name: 'Attack speed', words: /\b(attack|skill) speed\b/i, tags: ['attack'] },
  { name: 'Energy shield', words: /\benergy shield\b/i, has: ['EnergyShield'] },
  { name: 'Armour', words: /\barmour\b/i, has: ['Armour'] },
  { name: 'Evasion', words: /\b(evasion|evade|deflect\w*)\b/i, has: ['Evasion'] },
  { name: 'Life', words: /\blife\b/i, isForAll: true },
  { name: 'Mana', words: /\bmana\b/i, isForAll: true },
  { name: 'Fire', words: /\b(fire|ignite\w*|burning)\b/i, tags: ['fire'] },
  { name: 'Cold', words: /\b(cold|freez\w+|frozen|chill\w*)\b/i, tags: ['cold'] },
  { name: 'Lightning', words: /\b(lightning|shock\w*|electrocut\w+)\b/i, tags: ['lightning'] },
  { name: 'Elemental', words: /\b(elemental|exposure)\b/i, tags: ['fire', 'cold', 'lightning'] },
  { name: 'Chaos and poison', words: /\b(chaos|poison\w*|wither\w*)\b/i, tags: ['chaos'] },
  { name: 'Physical and bleeding', words: /\b(physical|bleed\w*)\b/i, tags: ['physical'] },
  { name: 'Stun and pin', words: /\b(stun\w*|daz\w+|pin(ned|ning)?|knockback)\b/i },
  { name: 'Projectiles', words: /\bprojectiles?\b/i, tags: ['projectile'] },
  { name: 'Melee', words: /\b(melee|strikes?|slams?)\b/i, tags: ['melee', 'strike', 'slam'] },
  { name: 'Area', words: /\b(area|aftershock\w*)\b/i, tags: ['area'] },
  { name: 'Duration', words: /\bduration\b/i, tags: ['duration'] },
  { name: 'Spells', words: /\bspells?\b/i, tags: ['spell'] },
  { name: 'Attacks', words: /\b(attacks?|weapons?|accuracy)\b/i, tags: ['attack'] },
  { name: 'Charges', words: /\bcharges?\b/i },
  { name: 'Rage', words: /\brage\b/i },
  { name: 'Cooldowns', words: /\bcooldown\b/i },
  { name: 'Spirit and presence', words: /\b(spirit|presence|reservation)\b/i, isForAll: true },
  { name: 'Attributes', words: /\b(strength|dexterity|intelligence|attributes?)\b/i },
  { name: 'Damage', words: /\bdamage\b/i, isForAll: true },
]

const holdsAny = (words: string[] = [], tags: string[] = []) =>
  words.some((word) => tags.includes(word))

/** Every theme, with whether your skills, weapon or defences have a use for it. */
export function themesOf({ skills, values }: Build): Theme[] {
  const used = skillsInUse(skills)
  const isOwn = ({ tags, weapons, has, isForAll, isForHits }: Rule) =>
    !!isForAll ||
    (!!isForHits && used.some(({ hits }) => hits)) ||
    used.some((skill) => holdsAny(tags, skill.tags)) ||
    used.some((skill) => !!weapons && !!skill.weapons && weapons.test(skill.weapons)) ||
    !!has?.some((id) => (values[id] ?? 0) > 0)
  return RULES.map((rule) => ({
    name: rule.name,
    matches: (text) => themeOfLine(text) === rule.name,
    isOwn: isOwn(rule),
  }))
}

export const OTHER_THEME = 'Other'
export const themeOfLine = (line: string) =>
  RULES.find(({ words }) => words.test(line))?.name ?? OTHER_THEME
