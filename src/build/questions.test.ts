import { describe, expect, it } from 'vitest'
import type { SkillNumbers } from '@/domain/numbers'
import type { Me } from '@/engine/types'
import type { Plan } from '@/stores/plans'
import {
  flipped,
  mainSkillOf,
  partsAbout,
  setupOf,
  startingNumbers,
  withMain,
} from './questions'

const part = (skill: string, number: number, damage: number): SkillNumbers => ({
  skill,
  part: number,
  per: 'second',
  names: {},
  now: { [`${skill}|${number}|damage`]: damage },
  shown: [],
})
const skills = [
  part('Exsanguinate', 1, 8001),
  part('Exsanguinate', 2, 0),
  part('Bonestorm', 1, 8888),
  part('Bonestorm', 2, 8893),
]

describe('partsAbout', () => {
  it('measures every part of the skill that does damage', () => {
    expect(partsAbout([], 'Bonestorm', skills)).toEqual([
      { skill: 'Bonestorm', part: 1 },
      { skill: 'Bonestorm', part: 2 },
    ])
    expect(partsAbout([], 'Exsanguinate', skills)).toEqual([{ skill: 'Exsanguinate', part: 1 }])
  })

  it('measures the parts among your numbers first, and keeps the others', () => {
    expect(partsAbout(['TotalEHP', 'Bonestorm|2|damage'], 'Bonestorm', skills)).toEqual([
      { skill: 'Bonestorm', part: 2 },
      { skill: 'Bonestorm', part: 1 },
    ])
  })

  it('measures a part among your numbers that does no damage', () => {
    expect(partsAbout(['Exsanguinate|2|Speed'], 'Exsanguinate', skills)).toEqual([
      { skill: 'Exsanguinate', part: 2 },
      { skill: 'Exsanguinate', part: 1 },
    ])
  })
})

const plan = (numbers?: string[], extra: string[] = []): Plan => ({
  tests: [],
  skip: [],
  numbers,
  extra,
})

describe('the main skill', () => {
  it('starts with the part the build names', () => {
    expect(startingNumbers({ main: 'Bonestorm', mainPart: 2 })[0]).toBe('Bonestorm|2|damage')
    expect(startingNumbers({ main: 'Bonestorm' })[0]).toBe('Bonestorm|1|damage')
    expect(startingNumbers({ main: '' })[0]).toBe('TotalEHP')
  })

  it('is the first skill among your numbers, or else the one the build names', () => {
    const start = { main: 'Bonestorm' }
    expect(mainSkillOf(start, plan())).toBe('Bonestorm')
    expect(mainSkillOf(start, plan(['Life', 'Exsanguinate|1|AverageHit']))).toBe('Exsanguinate')
    expect(mainSkillOf(start, plan(['Life'], ['Unleash|1|Speed']))).toBe('Unleash')
    expect(mainSkillOf(start, plan(['Life']))).toBe('Bonestorm')
  })

  it('puts the damage of the part you pick first, in place of the damage of the one before', () => {
    const picked = ['Bonestorm|1|damage', 'TotalEHP', 'Bonestorm|1|AverageHit', 'Life']
    expect(withMain(picked, { skill: 'Exsanguinate', part: 1 })).toEqual([
      'Exsanguinate|1|damage',
      'TotalEHP',
      'Bonestorm|1|AverageHit',
      'Life',
    ])
    expect(withMain(['Life', 'Bonestorm|2|damage'], { skill: 'Bonestorm', part: 2 })).toEqual([
      'Bonestorm|2|damage',
      'Life',
    ])
    expect(withMain(['Life'], { skill: 'Bonestorm', part: 1 })).toEqual([
      'Bonestorm|1|damage',
      'Life',
    ])
  })
})

describe('the switches', () => {
  const me = { main: 'Bonestorm', set: 1, ticked: ['conditionEnemyIgnited'] } as Me
  const switches = (isCode: boolean) => ({ me, plan: plan(), isCode })
  const skipOf = (isCode: boolean, mine: Partial<Plan> = {}) =>
    setupOf({ me, plan: { ...plan(), ...mine }, charms: false, isCode }).skip

  it('start a pasted code without its own boxes, and an import with them', () => {
    expect(skipOf(true)).toEqual(['conditionEnemyIgnited'])
    expect(skipOf(false)).toBeUndefined()
  })

  it('switch on a box of a code, and off one of an import', () => {
    expect(flipped(switches(true), 'conditionEnemyIgnited')).toEqual({
      tick: ['conditionEnemyIgnited'],
    })
    expect(skipOf(true, { tick: ['conditionEnemyIgnited'] })).toBeUndefined()
    expect(flipped(switches(false), 'conditionEnemyIgnited')).toEqual({
      skip: ['conditionEnemyIgnited'],
    })
    expect(flipped(switches(true), 'FullMana')).toEqual({ skip: ['FullMana'] })
  })
})
