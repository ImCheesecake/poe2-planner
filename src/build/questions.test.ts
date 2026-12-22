import { describe, expect, it } from 'vitest'
import type { SkillNumbers } from '@/domain/numbers'
import type { Me } from '@/engine/types'
import type { Plan } from '@/stores/plans'
import { flipped, mainSkillOf, partsAbout, setupOf, startingNumbers, withMain } from './questions'

const part = (skill: string, number: number, damage: number, hit = 0): SkillNumbers => ({
  skill,
  part: number,
  per: 'second',
  names: {},
  now: {
    [`${skill}|${number}|damage`]: damage,
    ...(hit && { [`${skill}|${number}|AverageHit`]: hit }),
  },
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

  it('measures every part of a skill that does no damage, like a curse in Blasphemy', () => {
    const blasphemy = [part('Blasphemy', 1, 0), part('Blasphemy', 2, 0)]
    expect(partsAbout([], 'Blasphemy', blasphemy)).toEqual([
      { skill: 'Blasphemy', part: 1 },
      { skill: 'Blasphemy', part: 2 },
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

const measured = (per: 'hit' | 'second', hit: number) => ({
  prefix: 'Bonestorm|2|',
  per: { now: per, after: per },
  now: { 'Bonestorm|2|AverageHit': hit },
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

  it('starts with one hit next to damage a second, from what PoB2 measured', () => {
    const start = { main: 'Bonestorm', mainPart: 2 }
    expect(startingNumbers(start, measured('second', 2438)).slice(0, 3)).toEqual([
      'Bonestorm|2|damage',
      'Bonestorm|2|AverageHit',
      'TotalEHP',
    ])
    expect(startingNumbers(start, measured('hit', 2438))[1]).toBe('TotalEHP')
    expect(startingNumbers(start, measured('second', 0))[1]).toBe('TotalEHP')
    expect(startingNumbers(start)[1]).toBe('TotalEHP')
  })

  it('puts the damage of the part you pick first, in place of the damage of the one before', () => {
    expect(withMain(['Life', 'Bonestorm|2|damage'], part('Bonestorm', 2, 8893))).toEqual([
      'Bonestorm|2|damage',
      'Life',
    ])
    expect(withMain(['Life'], part('Bonestorm', 1, 8888))).toEqual(['Bonestorm|1|damage', 'Life'])
  })

  it('puts its hit in place of the hit before, if you had that', () => {
    const picked = ['Bonestorm|1|damage', 'TotalEHP', 'Bonestorm|1|AverageHit', 'Life']
    expect(withMain(picked, part('Exsanguinate', 1, 8001, 4725))).toEqual([
      'Exsanguinate|1|damage',
      'Exsanguinate|1|AverageHit',
      'TotalEHP',
      'Life',
    ])
    expect(withMain(picked, part('Exsanguinate', 1, 8001))).toEqual([
      'Exsanguinate|1|damage',
      'TotalEHP',
      'Life',
    ])
    expect(withMain(['Bonestorm|1|damage', 'Life'], part('Exsanguinate', 1, 8001, 4725))).toEqual([
      'Exsanguinate|1|damage',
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
