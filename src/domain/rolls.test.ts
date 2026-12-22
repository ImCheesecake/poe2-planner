import { describe, expect, it } from 'vitest'
import type { Roll, Rolls } from '@/engine/item-answers'
import { namesFrom } from './names'
import type { NumberInfo } from './numbers'
import { atWeakest, flipHeld, flipRoll, notesOf, placesTaken, rangeRows, writeGain } from './rolls'

const info = (key: string, name: string, more: Partial<NumberInfo> = {}): NumberInfo => ({
  key,
  name,
  section: '',
  of: 'you',
  digits: 0,
  better: 'up',
  sidebar: true,
  ...more,
})
const life = info('Life', 'Total Life')
const fire = info('FireResist', 'Fire Resistance', { unit: '%' })
const mana = info('Mana', 'Total Mana')
const names = namesFrom([life, mana, fire, info('Dex', 'Dexterity')], [])

const roll = (id: string, more: Partial<Roll> = {}): Roll => ({
  id,
  text: id,
  kind: 'Suffix',
  low: [`low ${id}`],
  high: [`high ${id}`],
  diff: {},
  weakest: {},
  off: [],
  ...more,
})
const answer: Rolls = {
  rolls: [],
  idle: [],
  held: [],
  places: { Prefix: 3, Suffix: 3 },
  corrupted: false,
  instead: 'Oblivion Turn',
  bare: { FireResist: -12, Mana: -42 },
  short: [['Dexterity', 42, 45]],
}
const about = {
  answer,
  before: { FireResist: 63 },
  caps: { FireResist: 75 },
  names,
  picked: ['Life', 'Mana'],
}
const textsOf = (each: Roll) => notesOf(each, about, []).map(({ text }) => text)

describe('writeGain', () => {
  it('goes from the weakest roll to the strongest, with the sign and the unit once', () => {
    expect(writeGain(life, 95, 409).text).toBe('+95 to 409')
    expect(writeGain(fire, 6, 24).text).toBe('+6 to 24%')
  })
  it('is better only when the weakest roll is too', () => {
    expect(writeGain(life, -29, 355)).toEqual({ text: '-29 to +355', tone: undefined })
    expect(writeGain(life, -122, -12).text).toBe('-122 to -12')
    expect(writeGain(life, -122, 0)).toEqual({ text: '-122 to 0' })
  })
  it('says a gain only good rolls have', () => {
    expect(writeGain(life, 0, 88).text).toBe('up to +88')
  })
})

describe('notesOf', () => {
  it('says how much of a resistance matches what you wear, and how much is enough', () => {
    expect(textsOf(roll('fire', { diff: { FireResist: 24 }, weakest: { FireResist: 6 } }))).toEqual(
      ['12% to match Oblivion Turn, 24% to reach 75%.']
    )
  })
  it('says what an attribute has to make up for', () => {
    expect(textsOf(roll('dex', { diff: { Dex: 27 }, weakest: { Dex: 5 } }))).toEqual([
      'Without Oblivion Turn you are 3 Dexterity short. Any roll covers it, and so can other gear.',
    ])
    expect(textsOf(roll('all', { diff: { Dex: 13 }, weakest: { Dex: 2 } }))[0]).toContain(
      '3 or more covers it'
    )
  })
  it('says nothing of an attribute you have enough of', () => {
    const enough = { ...about, answer: { ...answer, short: [] } }
    expect(notesOf(roll('dex', { diff: { Dex: 27 }, weakest: { Dex: 5 } }), enough, [])).toEqual([])
  })
  it('says how much mana matches what you wear', () => {
    expect(textsOf(roll('mana', { diff: { Mana: 109 }, weakest: { Mana: 11 } }))).toEqual([
      'Total mana +11 to 109, 42 to match Oblivion Turn.',
    ])
  })
})

describe('ticking a stat', () => {
  const own = roll('fire', { off: [2] })
  const item = { off: [], add: ['typed'] }
  it('puts its strongest roll in the place of the same stat, and takes it back', () => {
    const ticked = flipRoll(item, own)
    expect(ticked).toEqual({ off: [2], add: ['typed', 'high fire'] })
    expect(flipRoll(ticked, own)).toEqual(item)
  })
  it('takes a stat off that the item has, and puts it back', () => {
    const without = flipHeld(item, 3)
    expect(without).toEqual({ off: [3], add: ['typed'] })
    expect(flipHeld(without, 3)).toEqual(item)
  })
  it('knows the item at the weakest rolls', () => {
    expect(atWeakest(flipRoll(item, own), [own]).add).toEqual(['typed', 'low fire'])
  })
  it('counts the places of what is on it and what you ticked', () => {
    const held = [
      { at: 2, text: 'fire', kind: 'Suffix' as const },
      { at: 3, text: 'dex', kind: 'Suffix' as const },
    ]
    const all = { ...answer, held, rolls: [own, roll('mana')] }
    expect(placesTaken(all, item, 'Suffix')).toBe(2)
    expect(placesTaken(all, flipRoll(item, own), 'Suffix')).toBe(2)
    expect(placesTaken(all, flipRoll(item, roll('mana')), 'Suffix')).toBe(3)
  })
})

const rowOf = (now: number, low: number, high: number) =>
  rangeRows(
    ['FireResist'],
    { now: { FireResist: now }, low: { FireResist: low }, high: { FireResist: high } },
    names
  )[0]

describe('an item with two lines from one stat', () => {
  it('has a place free once one of its lines is off', () => {
    const held = [1, 2, 3, 4].map((at) => ({ at, text: `${at}`, kind: 'Prefix' as const }))
    const full = { ...answer, held }
    expect(placesTaken(full, { off: [], add: [] }, 'Prefix')).toBe(3)
    expect(placesTaken(full, { off: [1], add: [] }, 'Prefix')).toBe(2)
  })
})

describe('rangeRows', () => {
  it('is better only when every roll is', () => {
    expect(rowOf(63, 57, 75)).toMatchObject({ now: '63%', after: '57 to 75%', tone: undefined })
    expect(rowOf(63, 69, 75)?.tone).toBe('better')
  })
  it('leaves out what stays the same', () => {
    expect(rowOf(13, 13, 13)).toBeUndefined()
  })
})
