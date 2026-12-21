import { describe, expect, it } from 'vitest'
import { namesFrom } from '@/domain/names'
import type { NumberInfo, SkillNumbers } from '@/domain/numbers'
import { pickGroups } from './pick-groups'

const catalogue: NumberInfo[] = [
  {
    key: 'damage',
    name: 'Damage',
    section: 'Skill Hit Damage',
    of: 'skill',
    digits: 0,
    derived: true,
  },
  { key: 'Speed', name: 'Attack Rate', section: '', of: 'skill', digits: 2, sidebar: true },
  { key: 'RageCost', name: 'Rage Cost', section: '', of: 'skill', digits: 0, sidebar: true },
  { key: 'Life', name: 'Total Life', section: 'Life', of: 'you', digits: 0, sidebar: true },
  { key: 'Ward', name: 'Ward', section: 'Ward', of: 'you', digits: 0, sidebar: true },
]
const skills: SkillNumbers[] = [
  {
    skill: 'Exsanguinate',
    part: 1,
    per: 'second',
    names: {},
    now: {
      'Exsanguinate|1|damage': 8001,
      'Exsanguinate|1|Speed': 1.27,
      'Exsanguinate|1|RageCost': 0,
    },
    shown: ['Exsanguinate|1|Speed'],
  },
  {
    skill: 'Herald of Ice',
    part: 1,
    per: 'hit',
    names: {},
    now: { 'Herald of Ice|1|damage': 0 },
    shown: [],
  },
  {
    skill: 'Bonestorm',
    part: 1,
    per: 'second',
    names: {},
    now: { 'Bonestorm|1|damage': 8888, 'Bonestorm|1|Speed': 0.9 },
    shown: ['Bonestorm|1|Speed'],
  },
]
const choices = {
  names: namesFrom(catalogue, skills),
  skills,
  main: 'Exsanguinate',
  you: { Life: 960, Ward: 0 },
  shown: ['Life'],
  picked: [],
}
const shown = (isAll: boolean) =>
  pickGroups({ ...choices, isAll }).map(({ title, ids }) => ({ title, ids }))

describe('pickGroups', () => {
  it("shows what PoB2's sidebar shows for the main skill, and the damage of the others that do some", () => {
    expect(shown(false)).toEqual([
      { title: 'Exsanguinate', ids: ['Exsanguinate|1|damage', 'Exsanguinate|1|Speed'] },
      { title: 'Your other skills', ids: ['Bonestorm|1|damage'] },
      { title: 'Life', ids: ['Life'] },
    ])
  })
  it('leaves out a part of the main skill that does no damage, unless none of them does or you picked it', () => {
    const bolt: SkillNumbers = {
      skill: 'Exsanguinate',
      part: 2,
      partName: 'Living Bolt (Attack)',
      per: 'hit',
      names: {},
      now: { 'Exsanguinate|2|damage': 0, 'Exsanguinate|2|Speed': 1 },
      shown: ['Exsanguinate|2|Speed'],
    }
    const titles = (main: string, picked: string[] = []) =>
      pickGroups({ ...choices, skills: [...skills, bolt], main, picked, isAll: false }).map(
        ({ title }) => title
      )
    expect(titles('Exsanguinate')).not.toContain('Exsanguinate, Living Bolt (Attack)')
    expect(titles('Exsanguinate', ['Exsanguinate|2|Speed'])).toContain(
      'Exsanguinate, Living Bolt (Attack)'
    )
    expect(titles('Herald of Ice')).toContain('Herald of Ice')
  })
  it('shows every number of every skill on request', () => {
    expect(shown(true).map(({ title }) => title)).toEqual([
      'Exsanguinate',
      'Herald of Ice',
      'Bonestorm',
      'Life',
      'Ward',
    ])
  })
})
