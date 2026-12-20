import { describe, expect, it } from 'vitest'
import { putSet, putSupport, socketOfTest, socketsOf } from './sockets'
import type { TestOf } from './tests'

const comet = {
  supports: [
    { id: 'zenith', name: 'Zenith II' },
    { id: 'zarokh', name: "Zarokh's Refrain" },
  ],
}
const [zenith, zarokh] = comet.supports.map((own) => ({ key: own.id, own, gem: own }))
const area = { id: 'area', name: 'Concentrated Area' }

describe('socketsOf', () => {
  it('shows your supports, then the empty sockets the skill has room for', () => {
    expect(socketsOf(comet, [], 3).map(({ key, gem }) => [key, gem?.name])).toEqual([
      ['zenith', 'Zenith II'],
      ['zarokh', "Zarokh's Refrain"],
      ['empty 0', undefined],
    ])
  })
  it('shows a tested support in the socket it replaces', () => {
    const test = putSupport('Comet', zarokh!, area)
    const sockets = socketsOf(comet, [test], 2)
    expect(sockets[1]).toMatchObject({ key: 'zarokh', gem: area, test })
  })
  it('makes room for supports added beyond the empty sockets', () => {
    const tests = [putSupport('Comet', { key: 'empty 0' }, area)]
    expect(socketsOf(comet, tests, 2).map(({ key }) => key)).toEqual([
      'zenith',
      'zarokh',
      'empty 0',
    ])
  })
})

describe('socketOfTest', () => {
  it('finds the socket a test is in', () => {
    const swap = putSupport('Comet', zarokh!, area)
    const added = [
      putSupport('Comet', { key: 'empty 0' }, area),
      putSupport('Comet', { key: 'empty 1' }, area),
    ]
    expect(socketOfTest(swap, [swap])).toBe('zarokh')
    expect(socketOfTest(added[1]!, added)).toBe('empty 1')
  })
})

describe('putSupport', () => {
  it('counts what the support waits for while you test it', () => {
    const waits = { ...area, waits: [{ name: 'your mana above 90%' }] }
    expect(putSupport('Comet', zenith!, waits).change).toMatchObject({
      kind: 'support',
      out: 'zenith',
      put: 'area',
      needs: ['your mana above 90%'],
    })
  })
  it('empties a socket without a support', () => {
    const test = putSupport('Comet', zenith!)
    expect(test.name).toBe('Empty socket')
    expect(test.change.put).toBeUndefined()
  })
})

describe('putSet', () => {
  it('keeps what is already there and fills the other sockets', () => {
    const sockets = [zenith!, zarokh!]
    const tests = putSet([], 'Comet', sockets, [{ id: 'zenith', name: 'Zenith II' }, area])
    expect(tests).toHaveLength(1)
    expect((tests[0] as TestOf<'support'>).change).toMatchObject({ out: 'zarokh', put: 'area' })
  })
  it('replaces earlier support tests on the same skill only', () => {
    const other = putSupport('Arc', { key: 'empty 0' }, area)
    const earlier = putSupport('Comet', zenith!, area)
    const tests = putSet([other, earlier], 'Comet', [zenith!, zarokh!], [area])
    expect(tests).toContain(other)
    expect(tests).not.toContain(earlier)
  })
})
