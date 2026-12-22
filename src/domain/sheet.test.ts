import { describe, expect, it } from 'vitest'
import { namesFrom } from './names'
import type { NumberInfo, Per, SkillNumbers } from './numbers'
import { damageOfSkills, limitsOf, othersOf, survivalOf } from './sheet'

const info = (key: string, name: string, more: Partial<NumberInfo> = {}): NumberInfo => ({
  key,
  name,
  section: '',
  of: 'you',
  digits: 0,
  better: 'up',
  ...more,
})
const names = namesFrom(
  [
    info('damage', 'Damage', { of: 'skill' }),
    info('AverageHit', 'Average Hit', { of: 'skill' }),
    info('FireResist', 'Fire Resistance', { unit: '%' }),
    info('ColdResist', 'Cold Resistance', { unit: '%' }),
    info('LightningResist', 'Lightning Resistance', { unit: '%' }),
    info('ChaosResist', 'Chaos Resistance', { unit: '%' }),
    info('Str', 'Strength'),
    info('SpiritUnreserved', 'Unreserved Spirit'),
    info('Life', 'Total Life'),
    info('Armour', 'Armour'),
    info('ManaRegenRecovery', 'Mana Regen'),
  ],
  []
)
const part = (skill: string, number: number, damage: number, per: Per, hit = 0): SkillNumbers => ({
  skill,
  part: number,
  partName: number > 1 ? 'explosion' : 'projectile',
  per,
  names: {},
  shown: [],
  now: { [`${skill}|${number}|damage`]: damage, [`${skill}|${number}|AverageHit`]: hit },
})

describe('limitsOf', () => {
  const now = { FireResist: 75, ColdResist: 62, Str: 50, ReqStr: 45, SpiritUnreserved: 10 }

  it('says how far a resistance is from the most it can be', () => {
    const after = { ...now, FireResist: 61, ColdResist: 76, ColdResistOverCap: 12 }
    const [fire, cold] = limitsOf({ now, after, names }, { FireResist: 75, ColdResist: 76 })
    expect(fire).toMatchObject({
      now: '75%',
      after: '61%',
      tone: 'worse',
      isShort: true,
      note: '14% short',
    })
    expect(cold).toMatchObject({ after: '76%', tone: 'better', isShort: false, note: '12% over' })
  })

  it('says an attribute against what you use, and leaves out one nothing needs', () => {
    const rows = limitsOf({ now, after: { ...now, Str: 40 }, names }, {})
    expect(rows.find(({ id }) => id === 'Str')).toMatchObject({ isShort: true, note: 'needs 45' })
    expect(rows.some(({ id }) => id === 'Dex')).toBe(false)
  })
})

describe('survivalOf', () => {
  it('leaves out what you have none of', () => {
    const rows = survivalOf({ now: { Life: 900, Armour: 0 }, after: { Life: 950 }, names })
    expect(rows).toEqual([{ id: 'Life', name: 'Life', now: '900', after: '950', tone: 'better' }])
  })
})

describe('damageOfSkills', () => {
  it('has a row for a hit next to damage a second, and names parts only when there are several', () => {
    const arc = part('Arc', 1, 500, 'second', 90)
    const bomb = [part('Bomb', 1, 100, 'hit'), part('Bomb', 2, 300, 'hit')]
    const rows = damageOfSkills([arc, ...bomb], [arc, ...bomb], names)
    expect(rows.map((each) => [each.skill, each.rows.map(({ name }) => name)])).toEqual([
      ['Arc', ['A second', 'A hit']],
      ['Bomb', ['Projectile, a hit', 'Explosion, a hit']],
    ])
  })
  it('keeps a skill that is gone and shows one that is new', () => {
    const rows = damageOfSkills([part('Arc', 1, 500, 'hit')], [part('Snap', 1, 70, 'hit')], names)
    expect(rows.map((each) => [each.rows[0]?.now, each.rows[0]?.after])).toEqual([
      ['500', 'none'],
      ['none', '70'],
    ])
  })
  it('compares no hit with damage a second', () => {
    const [arc] = damageOfSkills(
      [part('Arc', 1, 90, 'hit')],
      [part('Arc', 1, 500, 'second')],
      names
    )
    expect(arc?.rows[0]).toMatchObject({ now: '90 a hit', after: '500' })
    expect(arc?.rows[0]?.tone).toBeUndefined()
  })
})

it('othersOf leaves out what has a row already', () => {
  const both = { now: { ManaRegenRecovery: 20 }, after: { ManaRegenRecovery: 20 }, names }
  const rows = othersOf(['Life', 'ManaRegenRecovery'], new Set(['Life']), both)
  expect(rows.map(({ name, now }) => [name, now])).toEqual([['Mana regen', '20']])
})
