import { describe, expect, it } from 'vitest'
import type { SkillNumbers } from '@/domain/numbers'
import type { Me, OwnSkill } from '@/engine/types'
import type { Plan } from '@/stores/plans'
import {
  flipped,
  partsAbout,
  setupOf,
  setupOfChanges,
  startingNumbers,
  withSkill,
} from './questions'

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

const skill = (name: string, supports: number, hits = true, number = 1): OwnSkill => ({
  name,
  text: '',
  level: 1,
  hits,
  part: number,
  gems: Array.from({ length: supports }, (_, index) => ({ id: String(index), name: 'Support' })),
})

describe('the numbers you start with', () => {
  it('are the damage of the three skills with the most supports, then the character', () => {
    const own = [
      skill('Life Remnants', 5, false),
      skill('Exsanguinate', 3),
      skill('Mace Strike', 0),
      skill('Snap', 1),
      skill('Bonestorm', 4, true, 2),
      skill('Comet', 2),
    ]
    expect(startingNumbers({ skills: own }).slice(0, 4)).toEqual([
      'Bonestorm|2|damage',
      'Exsanguinate|1|damage',
      'Comet|1|damage',
      'TotalEHP',
    ])
  })

  it('are of any skill that does damage while none has a support', () => {
    expect(startingNumbers({ skills: [skill('Mace Strike', 0)] })[0]).toBe('Mace Strike|1|damage')
    expect(startingNumbers({ skills: [] })[0]).toBe('TotalEHP')
  })
})

it('withSkill puts the damage of a skill in, or takes every number of it out', () => {
  const picked = ['Bonestorm|2|damage', 'Bonestorm|2|Speed', 'Life']
  expect(withSkill(picked, { skill: 'Exsanguinate', part: 1 })).toEqual([
    'Bonestorm|2|damage',
    'Bonestorm|2|Speed',
    'Exsanguinate|1|damage',
    'Life',
  ])
  expect(withSkill(picked, { skill: 'Bonestorm', part: 1 })).toEqual(['Life'])
})

it('setupOfChanges measures what you change on every skill you use, each once', () => {
  const me = {
    skills: [skill('Bonestorm', 3), skill('Exsanguinate', 2), skill('Unleash', 2, false)],
  }
  const setup = { skill: 'Bonestorm', set: 1, assume: true } as const
  expect(setupOfChanges(setup, me).also).toEqual([{ skill: 'Exsanguinate', part: 1 }])
  const also = [{ skill: 'Exsanguinate', part: 2 }]
  expect(setupOfChanges({ ...setup, also }, me).also).toEqual(also)
})

describe('the switches', () => {
  const me = {
    main: 'Bonestorm',
    skills: [skill('Bonestorm', 1)],
    set: 1,
    ticked: ['conditionEnemyIgnited'],
  } as Me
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
