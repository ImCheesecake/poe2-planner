import type { OwnSkill, Shortage, WornItem } from '@/engine/types'
import { romanOf } from './game'

export const count = (amount: number, what: string) =>
  `${amount.toLocaleString('en-US')} ${what}${amount === 1 ? '' : 's'}`

export const listed = (names: string[]) =>
  names.length < 2 ? names.join() : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`

export const sentences = (parts: (string | false | undefined)[]) => parts.filter(Boolean).join(' ')

/** The weapon set PoB2 counts with, and why when it isn't the one you chose. */
export const saySetOut = (set: number, chosen: number, skill: string) =>
  `Weapon set ${romanOf(set)} is out${set === chosen ? '' : `, because ${skill} needs it`}.`

export const sayShortage = (short: Shortage[]) =>
  short.map(([name, has, needs]) => `${name} ${has}, you need ${needs}`).join('. ')

/** Lines PoB2 can't read do something in the game, but not in these numbers. */
export const sayNotCounted = (lines: number) => (lines ? `${count(lines, 'line')} not counted` : '')

export type Matches = (text: string) => boolean

const OTHER_FORMS: Record<string, string> = {
  freeze: '(freez|frozen)',
  es: '(es|energy shield)',
}
/** Finds words that start with what was typed. Nothing for less than two letters. */
export function search(typed: string): Matches | null {
  const word = typed.trim().toLowerCase()
  if (word.length < 2) return null
  const pattern = new RegExp(
    `(?<!\\w)${OTHER_FORMS[word] ?? word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`,
    'i'
  )
  return (text) => pattern.test(text)
}

export const textOfItem = (item: WornItem) =>
  [item.name, item.base, ...item.grants, ...item.implicit, ...item.mods, ...item.runeMods].join(
    '\n'
  )
export const textOfSkill = (skill: OwnSkill) =>
  [skill.name, skill.text, ...skill.gems.map((gem) => gem.name)].join('\n')

export const shortDate = (time: number) =>
  new Date(time).toLocaleString('en-GB', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  })

/** A name in the middle of a sentence, or at its start. A first word with more capitals, like AoE or DPS, keeps them. */
export const lowerFirst = (text: string) =>
  /^\S+[A-Z]/.test(text) ? text : text.charAt(0).toLowerCase() + text.slice(1)
export const upperFirst = (text: string) => text.charAt(0).toUpperCase() + text.slice(1)
