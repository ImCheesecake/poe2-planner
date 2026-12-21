import { describe, expect, it } from 'vitest'
import { moveOnto, movesOf } from './moves'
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
  { key: 'ReqStr', name: 'Strength Required', section: 'Attributes', of: 'you', digits: 0 },
]
const names = namesFrom(catalogue, [])

describe('movesOf', () => {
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

  it('says every number that moved when the tooltip has none of them', () => {
    expect(movesOf({ diff: { ReqStr: -1 }, shown: [] }, [], names)).toEqual(['ReqStr'])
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
