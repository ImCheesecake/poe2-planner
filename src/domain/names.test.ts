import { describe, expect, it } from 'vitest'
import { byGroup, groupName, inGroups, namesFrom, sentenceCase, spaced } from './names'
import type { NumberInfo, SkillNumbers } from './numbers'

const catalogue: NumberInfo[] = [
  { key: 'damage', name: 'Damage', section: 'Skill Hit Damage', of: 'skill', digits: 0 },
  { key: 'Speed', name: 'Attack Rate', section: 'Speed', of: 'skill', digits: 2 },
  { key: 'Life', name: 'Total Life', section: 'Life', of: 'you', digits: 0 },
]
const skills: SkillNumbers[] = [
  {
    skill: 'Exsanguinate',
    part: 1,
    per: 'second',
    names: { Speed: 'Cast Rate' },
    now: {},
    shown: [],
  },
  {
    skill: 'Bonestorm',
    part: 2,
    partName: 'explosion',
    per: 'hit',
    names: {},
    now: {},
    shown: [],
  },
  {
    skill: 'Wolf Pack',
    part: 1,
    per: 'second',
    minion: true,
    names: {},
    now: {},
    shown: [],
  },
]
const names = namesFrom(catalogue, skills)

describe('sentenceCase', () => {
  it('keeps words in capitals', () => {
    expect(sentenceCase('Total Life')).toBe('Total life')
    expect(sentenceCase('Total DPS')).toBe('Total DPS')
    expect(sentenceCase('AoE Radius')).toBe('AoE radius')
  })
})

describe('groupName', () => {
  it('leaves out a part named like its skill', () => {
    expect(groupName({ skill: 'Ice Nova', partName: 'ice nova' })).toBe('Ice Nova')
    expect(groupName({ skill: 'Engage', partName: 'explosion' })).toBe('Engage, explosion')
  })

  it('names another skill of the group as PoB2 writes it', () => {
    expect(groupName({ skill: 'Spellslinger', partName: 'Living Bomb' })).toBe(
      'Spellslinger, Living Bomb'
    )
  })
})

describe('byGroup', () => {
  it('keeps the numbers of a part together, in the order their parts first come', () => {
    const ids = ['Bonestorm|2|damage', 'Life', 'Exsanguinate|1|damage', 'Bonestorm|2|Speed']
    expect(byGroup(ids, names)).toEqual([
      'Bonestorm|2|damage',
      'Bonestorm|2|Speed',
      'Life',
      'Exsanguinate|1|damage',
    ])
  })
})

describe('spaced', () => {
  it('puts room between the numbers of two parts', () => {
    const ids = ['Bonestorm|2|damage', 'Bonestorm|2|Speed', 'Life']
    expect(spaced(ids, names)).toEqual(['Bonestorm|2|damage', 'Bonestorm|2|Speed', null, 'Life'])
  })
})

describe('namesFrom', () => {
  it("names a skill's numbers for that skill", () => {
    expect(names.nameOf('Exsanguinate|1|Speed')).toEqual({
      group: 'Exsanguinate',
      name: 'Cast rate',
    })
    expect(names.nameOf('Exsanguinate|1|damage').name).toBe('Damage a second')
    expect(names.nameOf('Bonestorm|2|damage')).toEqual({
      group: 'Bonestorm, explosion',
      name: 'Damage a hit',
    })
  })
  it("names the character's numbers the way PoB2's sidebar shows them", () => {
    const shown = namesFrom(catalogue, skills, {
      shown: ['Life'],
      names: { Life: 'Life Recovery' },
    })
    expect(shown.nameOf('Life').name).toBe('Life recovery')
    expect(shown.nameOf('Exsanguinate|1|Life').name).toBe('Total life')
  })
  it('says what is a minion and what is yours', () => {
    expect(names.nameOf('Exsanguinate|1|minion:Speed').name).toBe('Minion attack rate')
    expect(names.nameOf('Wolf Pack|1|damage').name).toBe('Minion damage a second')
    expect(names.nameOf('Life')).toEqual({ name: 'Total life' })
    expect(names.sayName('Exsanguinate|1|Speed')).toBe('Exsanguinate: cast rate')
  })
  it('names the part, not the skill, in a list about that skill', () => {
    expect(names.sayPart('Bonestorm|2|damage', 'Bonestorm')).toBe('Explosion: damage a hit')
    expect(names.sayPart('Exsanguinate|1|Speed', 'Exsanguinate')).toBe('Cast rate')
    expect(names.sayPart('Exsanguinate|1|Speed', 'Bonestorm')).toBe('Exsanguinate: cast rate')
    expect(names.sayPart('Life', 'Bonestorm')).toBe('Total life')
  })
  it('heads the numbers of a part with the part alone in a list about its skill', () => {
    expect(names.headOf('Bonestorm|2|damage', 'Bonestorm')).toBe('Explosion')
    expect(names.headOf('Bonestorm|2|damage')).toBe('Bonestorm, explosion')
    expect(names.headOf('Exsanguinate|1|Speed', 'Exsanguinate')).toBe('Exsanguinate')
    expect(names.headOf('Life', 'Bonestorm')).toBeUndefined()
  })
})

describe('inGroups', () => {
  it("keeps a skill's numbers together", () => {
    const ids = ['Exsanguinate|1|damage', 'Life', 'Exsanguinate|1|Speed']
    expect(inGroups(ids, names)).toEqual([
      { group: 'Exsanguinate', ids: ['Exsanguinate|1|damage', 'Exsanguinate|1|Speed'] },
      { group: undefined, ids: ['Life'] },
    ])
  })
})
