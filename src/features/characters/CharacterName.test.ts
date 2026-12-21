import { describe, expect, it } from 'vitest'
import type { Pasted } from '@/stores/characters'
import { sayAbout } from './CharacterName'

const character: Pasted = {
  id: 'code 1',
  version: '1',
  code: '',
  name: 'Blood Mage',
  class: 'Witch',
  ascendancy: 'Blood Mage',
  level: 55,
  main: 'Bonestorm',
  time: 0,
}
const plan = (numbers?: string[]) => ({ tests: [], skip: [], extra: [], numbers })

describe('the line under a name', () => {
  it('says the main skill you picked, or else the one the code names', () => {
    expect(sayAbout(character, plan())).toBe('Level 55, Bonestorm')
    expect(sayAbout(character, plan(['Exsanguinate|1|damage', 'Life']))).toBe(
      'Level 55, Exsanguinate'
    )
  })

  it('says only the level when nothing does damage', () => {
    expect(sayAbout({ ...character, main: '' }, plan())).toBe('Level 55')
  })
})
