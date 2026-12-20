import { describe, expect, it } from 'vitest'
import { byStat, differenceOf, sayDifferences, statOf, writeStat } from './stats'

describe('differenceOf', () => {
  it('writes a gain with a plus and calls it better', () => {
    expect(differenceOf({ damage: 136217 }, 'damage')).toEqual({ text: '+136,217', tone: 'better' })
  })
  it('calls a higher cost worse', () => {
    expect(differenceOf({ ManaCost: 37 }, 'ManaCost')).toEqual({ text: '+37', tone: 'worse' })
  })
  it('leaves out what rounds to nothing', () => {
    expect(differenceOf({ Speed: 0.001 }, 'Speed')).toEqual({ text: '' })
    expect(differenceOf(undefined, 'Life')).toEqual({ text: '' })
  })
})

describe('writeStat', () => {
  it('writes a dash where PoB2 has no number, never a zero', () => {
    expect(writeStat(statOf('Life'), {})).toBe('–')
    expect(writeStat(statOf('AverageHit'), { AverageHit: 0 })).toBe('–')
  })
  it('writes the number when there is one', () => {
    expect(writeStat(statOf('damage'), { damage: 306287 })).toBe('306,287')
  })
})

describe('sayDifferences', () => {
  it('says when nothing changes', () => {
    expect(sayDifferences({})).toBe('Changes no number')
  })
})

describe('byStat', () => {
  it('puts the highest first and falls back to damage, then the name', () => {
    const rows = [
      { name: 'Bravo', diff: { Life: 10, damage: 5 } },
      { name: 'Alpha', diff: { Life: 10, damage: 5 } },
      { name: 'Charlie', diff: { Life: 10, damage: 9 } },
      { name: 'Delta', diff: { Life: 20 } },
    ]
    expect(rows.toSorted(byStat('Life')).map(({ name }) => name)).toEqual([
      'Delta',
      'Charlie',
      'Alpha',
      'Bravo',
    ])
  })
})
