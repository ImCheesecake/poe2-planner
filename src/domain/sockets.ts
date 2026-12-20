import type { SkillGroup } from '@/engine/types'
import { isSupport, makeTest, type Test, type TestOf } from './tests'

interface Gem {
  id: string
  name: string
}
interface SupportGem extends Gem {
  waits?: { name: string }[]
}
export interface Socket {
  key: string
  /** The support you have in it. */
  own?: Gem
  /** What is in it with your tests. */
  gem?: Gem
  test?: TestOf<'support'>
}

const gemOf = ({ name, change }: TestOf<'support'>) =>
  change.put ? { id: change.put, name } : undefined

/** group is the skill as it is without the supports you test on it. */
export function socketsOf(
  group: Pick<SkillGroup, 'supports'>,
  tests: TestOf<'support'>[],
  room: number
): Socket[] {
  const filled = group.supports.map((own) => {
    const test = tests.find(({ change }) => change.out === own.id)
    return { key: own.id, own, test, gem: test ? gemOf(test) : own }
  })
  const added = tests.filter(({ change }) => !change.out)
  const empty = Array.from(
    { length: Math.max(room - filled.length, added.length) },
    (_, index): Socket => {
      const test = added[index]
      return { key: emptySocket(index), test, gem: test && gemOf(test) }
    }
  )
  return [...filled, ...empty]
}

const emptySocket = (index: number) => `empty ${index}`
/** The key of the socket a test is about. */
export const socketOfTest = (test: TestOf<'support'>, tests: TestOf<'support'>[]) =>
  test.change.out ?? emptySocket(tests.filter(({ change }) => !change.out).indexOf(test))

/** What the support waits for counts while you test it. */
export const putSupport = (skill: string, socket: Socket, gem?: SupportGem): TestOf<'support'> =>
  makeTest({
    name: gem?.name ?? 'Empty socket',
    replaces: socket.own?.name,
    change: {
      kind: 'support',
      skill,
      out: socket.own?.id,
      put: gem?.id,
      needs: gem?.waits?.[0] && [gem.waits[0].name],
    },
  })

/** Every socket of the skill at once. What is in the set and already there stays. */
export function putSet(tests: Test[], skill: string, sockets: Socket[], gems: Gem[]): Test[] {
  const fresh = gems.filter((gem) => !sockets.some(({ own }) => own?.id === gem.id))
  const open = sockets.filter(({ own }) => !gems.some((gem) => gem.id === own?.id))
  const others = tests.filter((test) => !(isSupport(test) && test.change.skill === skill))
  const changed = open.flatMap((socket, index) =>
    fresh[index] || socket.own ? [putSupport(skill, socket, fresh[index])] : []
  )
  return [...others, ...changed]
}
