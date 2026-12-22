import { describe, expect, it } from 'vitest'
import type { Me, OwnSkill } from '@/engine/types'
import { roomIn } from './skills'

const skill = (supports: number, free?: number): OwnSkill => ({
  name: 'Exsanguinate',
  text: '',
  level: 13,
  part: 1,
  ...(free !== undefined && { free }),
  gems: Array.from({ length: supports }, (_, index) => ({
    id: `support ${index}`,
    name: `Support ${index}`,
    support: true,
  })),
})
const roomOf = (own: OwnSkill) => roomIn({ me: { skills: [own] } as Me, tests: [] }, 'Exsanguinate')

describe('roomIn', () => {
  it('counts the empty sockets of an import', () => {
    expect(roomOf(skill(3, 1))).toBe(4)
    expect(roomOf(skill(3, 0))).toBe(3)
  })

  it('counts only the sockets with a support in for a code, and at least two', () => {
    expect(roomOf(skill(3))).toBe(3)
    expect(roomOf(skill(1))).toBe(2)
    expect(roomOf(skill(0))).toBe(2)
  })

  it('gives a skill you add two sockets', () => {
    expect(roomIn({ me: { skills: [] } as unknown as Me, tests: [] }, 'Bonestorm')).toBe(2)
  })
})

describe('roomIn with sockets you set', () => {
  const me = { skills: [skill(3, 1)] } as Me
  it('takes the count you set', () => {
    expect(roomIn({ me, tests: [], sockets: { Exsanguinate: 5 } }, 'Exsanguinate')).toBe(5)
    expect(
      roomIn(
        { me: { skills: [] } as unknown as Me, tests: [], sockets: { Bonestorm: 3 } },
        'Bonestorm'
      )
    ).toBe(3)
  })

  it('never gives fewer than the supports in it', () => {
    expect(roomIn({ me, tests: [], sockets: { Exsanguinate: 2 } }, 'Exsanguinate')).toBe(3)
  })
})
