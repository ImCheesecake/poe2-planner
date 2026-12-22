import { describe, expect, it } from 'vitest'
import { commonMoves, moveOnto, movesOf, withoutTwins } from './moves'
import { namesFrom } from './names'
import type { NumberInfo } from './numbers'

const catalogue: NumberInfo[] = [
  {
    key: 'damage',
    name: 'Damage',
    section: 'Skill Hit Damage',
    of: 'skill',
    digits: 0,
    derived: true,
  },
  { key: 'AverageHit', name: 'Average Hit', section: 'Skill Hit Damage', of: 'skill', digits: 1 },
  { key: 'RemnantEffectMod', name: 'Remnant Effect Mod', section: 'Misc', of: 'skill', digits: 2 },
  { key: 'LifeGainPerRemnant', name: 'Life per Remnant', section: 'Misc', of: 'skill', digits: 0 },
  {
    key: 'FlaskLifeRecovery',
    name: 'Life flask recovery',
    section: 'Flasks',
    of: 'you',
    digits: 0,
    derived: true,
  },
  {
    key: 'ReqStr',
    name: 'Strength Required',
    section: 'Attributes',
    of: 'you',
    digits: 0,
    price: 'attributes',
  },
  { key: 'Speed', name: 'Attack Rate', section: 'Skill Hit Damage', of: 'skill', digits: 2 },
  {
    key: 'CritMultiplier',
    name: 'Crit Multiplier',
    section: 'Crits',
    of: 'skill',
    digits: 0,
    unit: '%',
    scale: 'pc',
  },
  { key: 'Spirit', name: 'Spirit', section: 'Spirit', of: 'you', digits: 0, sidebar: true },
  { key: 'SpiritUnreserved', name: 'Unreserved Spirit', section: 'Spirit', of: 'you', digits: 0 },
  {
    key: 'SpiritUnreservedPercent',
    name: 'Unreserved Spirit as % of spirit',
    section: 'Spirit',
    of: 'you',
    digits: 0,
    unit: '%',
    share: { of: 'SpiritUnreserved', pool: 'Spirit' },
  },
]
const names = namesFrom(catalogue, [])

describe('movesOf', () => {
  const reserves = { SpiritUnreserved: -30, SpiritUnreservedPercent: -23 }
  const shown = ['SpiritUnreserved', 'SpiritUnreservedPercent']

  it('leaves out a number of a part that moved exactly as one asked about', () => {
    const diff = { 'Essence Drain|2|damage': 70950.2, 'Essence Drain|2|AverageHit': 70950.2 }
    const moves = { diff, shown: ['Essence Drain|2|AverageHit'] }
    expect(movesOf(moves, ['Essence Drain|2|damage'], names)).toEqual(['Essence Drain|2|damage'])
  })

  it('leaves out a minion number that moved as the damage of a skill that only brings minions', () => {
    const minions = namesFrom(catalogue, [
      { skill: 'Navira', part: 1, per: 'second', minion: true, names: {} },
    ])
    const diff = { 'Navira|1|damage': -23089, 'Navira|1|minion:AverageHit': -23089 }
    const moves = { diff, shown: ['Navira|1|minion:AverageHit'] }
    expect(movesOf(moves, ['Navira|1|damage'], minions)).toEqual(['Navira|1|damage'])
  })

  it('says a number of another part that moved as much', () => {
    const diff = { 'Essence Drain|2|damage': 100, 'Essence Drain|1|AverageHit': 100 }
    const moves = { diff, shown: ['Essence Drain|1|AverageHit'] }
    expect(movesOf(moves, ['Essence Drain|2|damage'], names)).toEqual([
      'Essence Drain|2|damage',
      'Essence Drain|1|AverageHit',
    ])
  })

  it('says what it asks of your attributes only when asked for', () => {
    const moves = { diff: { ReqStr: 5, Spirit: 10 }, shown: ['ReqStr'] }
    expect(movesOf(moves, [], names)).toEqual(['Spirit'])
    expect(movesOf(moves, ['ReqStr'], names)).toEqual(['ReqStr'])
  })

  it('says a share of a pool that stays the same once, as the amount', () => {
    expect(movesOf({ diff: reserves, shown }, [], names)).toEqual(['SpiritUnreserved'])
  })

  it('says a share as well when the pool moves', () => {
    const diff = { ...reserves, Spirit: 30, SpiritUnreservedPercent: 1 }
    expect(movesOf({ diff, shown: [...shown, 'Spirit'] }, [], names)).toEqual([
      'SpiritUnreserved',
      'SpiritUnreservedPercent',
      'Spirit',
    ])
  })

  it('keeps the share that was asked for and leaves out the amount', () => {
    expect(movesOf({ diff: reserves, shown }, ['SpiritUnreservedPercent'], names)).toEqual([
      'SpiritUnreservedPercent',
    ])
  })

  it('says what the tooltip shows, and no more of a skill it says something about', () => {
    const diff = {
      'Exsanguinate|1|damage': 100,
      'Exsanguinate|1|AverageHit': 20,
      'Exsanguinate|1|RemnantEffectMod': 1,
    }
    expect(movesOf({ diff, shown: ['Exsanguinate|1|AverageHit'] }, [], names)).toEqual([
      'Exsanguinate|1|damage',
      'Exsanguinate|1|AverageHit',
    ])
  })

  it("says the Calcs tab's numbers of a skill the tooltip has nothing about", () => {
    const diff = {
      FlaskLifeRecovery: 213,
      'Life Remnants|1|LifeGainPerRemnant': -44,
      'Life Remnants|1|RemnantEffectMod': -0.25,
    }
    expect(movesOf({ diff, shown: [] }, [], names)).toEqual([
      'FlaskLifeRecovery',
      'Life Remnants|1|RemnantEffectMod',
      'Life Remnants|1|LifeGainPerRemnant',
    ])
  })

  it('says no Calcs numbers of a part that was asked about, also when its number barely moved', () => {
    const diff = { 'Engage|1|damage': -0.4, 'Engage|1|RemnantEffectMod': -0.2, Spirit: 5 }
    expect(movesOf({ diff, shown: ['Spirit'] }, ['Engage|1|damage'], names)).toEqual(['Spirit'])
  })

  it('says every number that moved when the tooltip has none of them', () => {
    expect(movesOf({ diff: { Spirit: -1 }, shown: [] }, [], names)).toEqual(['Spirit'])
  })
})

describe('moveOnto', () => {
  it("shows another skill's numbers in the columns of the one it would replace", () => {
    const onto = { skill: 'Exsanguinate', part: 1 }
    const moves = {
      diff: { 'Unearth|1|damage': 200, 'Unearth|1|minion:Life': 667, Life: -5 },
      shown: ['Unearth|1|minion:Life', 'Life'],
    }
    expect(moveOnto(moves, 'Unearth', onto)).toEqual({
      diff: { 'Exsanguinate|1|damage': 200, 'Exsanguinate|1|minion:Life': 667, Life: -5 },
      shown: ['Exsanguinate|1|minion:Life', 'Life'],
    })
  })
})

const hit = (damage: number, average: number) => ({
  diff: { 'Exsanguinate|1|damage': damage, 'Exsanguinate|1|AverageHit': average },
  shown: ['Exsanguinate|1|AverageHit'],
})
describe('commonMoves', () => {
  it('is what more than half of the rows that move anything move', () => {
    const rows = [hit(100, 20), hit(50, -10), { diff: { 'Exsanguinate|1|damage': 5 } }, {}]
    expect(commonMoves(rows, ['Exsanguinate|1|damage'], names)).toEqual([
      'Exsanguinate|1|AverageHit',
    ])
    expect(commonMoves([hit(1, 0), hit(2, 0), hit(3, 4)], [], names)).toEqual([
      'Exsanguinate|1|damage',
    ])
  })

  it('counts a number for a column also in rows where it moved as much as one', () => {
    const shown = ['Spear Throw|1|AverageHit']
    const moved: [number, number][] = [
      [10, 10],
      [5, 5],
      [4, 2],
    ]
    const rows = moved.map(([damage, average]) => ({
      diff: { 'Spear Throw|1|damage': damage, 'Spear Throw|1|AverageHit': average },
      shown,
    }))
    expect(commonMoves(rows, ['Spear Throw|1|damage'], names)).toEqual(['Spear Throw|1|AverageHit'])
  })

  it('counts no Calcs numbers of a part with a column, also where its damage barely moved', () => {
    const diff = {
      'Sword Slash|1|damage': 50,
      'Sword Slash|2|damage': 0.2,
      'Sword Slash|2|RemnantEffectMod': 1,
    }
    const damage = ['Sword Slash|1|damage', 'Sword Slash|2|damage']
    expect(commonMoves([{ diff }, { diff }], damage, names)).toEqual([])
  })
})

describe('withoutTwins', () => {
  it('leaves out a number that says the same as one before it in every row', () => {
    const rows = [
      { diff: { 'Exsanguinate|1|damage': 54, 'Exsanguinate|1|LifeGainPerRemnant': 54 } },
      { diff: { 'Exsanguinate|1|damage': -20, 'Exsanguinate|1|LifeGainPerRemnant': -20 } },
    ]
    const ids = ['Exsanguinate|1|damage', 'Exsanguinate|1|LifeGainPerRemnant']
    expect(withoutTwins(ids, rows, names)).toEqual(['Exsanguinate|1|damage'])
    expect(withoutTwins(ids, [...rows, { diff: { 'Exsanguinate|1|damage': 1 } }], names)).toEqual(
      ids
    )
  })

  it('counts the same number written with more digits as a twin', () => {
    const ids = ['Exsanguinate|1|damage', 'Exsanguinate|1|AverageHit']
    const rows = [
      { diff: { 'Exsanguinate|1|damage': 72097, 'Exsanguinate|1|AverageHit': 72096.9 } },
      { diff: { 'Exsanguinate|1|damage': -3, 'Exsanguinate|1|AverageHit': -3.2 } },
    ]
    expect(withoutTwins(ids, rows, names)).toEqual(['Exsanguinate|1|damage'])
    const apart = [
      ...rows,
      { diff: { 'Exsanguinate|1|damage': 10, 'Exsanguinate|1|AverageHit': 8.6 } },
    ]
    expect(withoutTwins(ids, apart, names)).toEqual(ids)
  })

  it('compares numbers as they are written, a share as a percentage', () => {
    const ids = ['Engage|1|Speed', 'Engage|1|CritMultiplier']
    const rows = [
      { diff: { 'Engage|1|Speed': 0.1, 'Engage|1|CritMultiplier': 0.3 } },
      { diff: { 'Engage|1|Speed': -0.2, 'Engage|1|CritMultiplier': 0.15 } },
    ]
    expect(withoutTwins(ids, rows, names)).toEqual(ids)
  })
})
