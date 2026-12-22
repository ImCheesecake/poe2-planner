import { expect, it } from 'vitest'
import { sayAbout } from './CharacterName'

it('the line under a name says the level, and the ascendancy unless that is the name', () => {
  const character = { name: 'Lippe', class: 'Witch', ascendancy: 'Blood Mage', level: 55 }
  expect(sayAbout(character)).toBe('Level 55 Blood Mage')
  expect(sayAbout({ ...character, ascendancy: '' })).toBe('Level 55 Witch')
  expect(sayAbout({ ...character, name: 'Blood Mage' })).toBe('Level 55')
})
