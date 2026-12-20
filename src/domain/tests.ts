import type { Change, SkillGroup } from '@/engine/types'

/** One thing you try. The change is what PoB2 gets to hear, the rest is for the page. */
export interface Test<C extends Change = Change> {
  id: string
  name: string
  change: C
  /** The name of the support that was in the socket. */
  replaces?: string
  /** The pasted item this is. */
  pasted?: string
}
type Kind = Change['kind']
export type TestOf<K extends Kind> = Test<Extract<Change, { kind: K }>>

export const makeTest = <C extends Change>(test: Omit<Test<C>, 'id'>): Test<C> => ({
  id: crypto.randomUUID(),
  ...test,
})

const ofKind =
  <K extends Kind>(kind: K) =>
  (test: Test): test is TestOf<K> =>
    test.change.kind === kind
export const isSupport = ofKind('support')
export const isSkill = ofKind('skill')
export const isItem = ofKind('item')
export const isTake = ofKind('take')

export const supportsOn = (tests: Test[], skill: string) =>
  tests.filter(isSupport).filter((test) => test.change.skill === skill)
export const skillInstead = (tests: Test[], skill: string) =>
  tests.filter(isSkill).find((test) => test.change.instead === skill)
export const extraSkills = (tests: Test[]) =>
  tests.filter(isSkill).filter((test) => !test.change.instead)
export const itemIn = (tests: Test[], slot: string) =>
  tests.filter(isItem).find((test) => test.change.slot === slot)
export const nodeTaken = (tests: Test[], id: number) =>
  tests.filter(isTake).find((test) => test.change.id === id)

export const without = (tests: Test[], ...gone: (Test | undefined)[]) =>
  tests.filter((test) => !gone.includes(test))
/** A skill takes the supports you test on it along. */
export const stop = (tests: Test[], test: Test) =>
  without(tests, test, ...(isSkill(test) ? supportsOn(tests, test.name) : []))
/** In the same place in the list, or at the end when the old one isn't there. */
export const swap = (tests: Test[], old: Test | undefined, next: Test) =>
  old ? tests.map((test) => (test === old ? next : test)) : [...tests, next]

/** A skill can be listed twice, when an item brings one you have. The other copy is spare. */
export const groupOf = (groups: SkillGroup[], skill: string) =>
  groups.find(
    (group) => !group.spare && (group.name === skill || group.name.startsWith(`${skill},`))
  )
