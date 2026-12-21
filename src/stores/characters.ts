import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { Imported } from '@/engine/pob'

interface About {
  id: string
  /** Another one after every new code or import. */
  version: string
  name: string
  class: string
  ascendancy: string
  level: number
  /** The main skill the build names. */
  main: string
  time: number
}
/** A character that came as a PoB code. */
export interface Pasted extends About {
  code: string
  /** Its page on poe.ninja. */
  link?: string
  isImport?: false
}
/** A character imported in PoB2 on the computer that serves the page. It comes with the page, and gets its new imports by itself. */
export interface Own extends About, Imported {
  isImport: true
  /** Words to look for on its tree. */
  words: string[]
}
export type Character = Pasted | Own

interface Characters {
  added: Pasted[]
}
type Version0 = Omit<Pasted, 'level' | 'main'> & { about?: string }
/** Before you could pick the main skill, the line under the name was saved as it was written. */
const fromVersion0 = ({ about = '', ...character }: Version0): Pasted => {
  const [, level = '0', main = ''] = /^Level (\d+), (.*)$/.exec(about) ?? []
  return { ...character, level: Number(level), main }
}

/** The characters that came as a code. They stay in this browser. */
export const useCharacters = create<Characters>()(
  persist((): Characters => ({ added: [] }), {
    name: 'poe2-planner.characters',
    version: 1,
    migrate: (saved, version) => {
      const { added = [] } = (saved ?? {}) as { added?: Version0[] }
      return { added: version < 1 ? added.map(fromVersion0) : (added as Pasted[]) }
    },
  })
)
/** Another tab can have added one in the meantime. */
addEventListener('storage', ({ key }) => {
  if (key === useCharacters.persist.getOptions().name) void useCharacters.persist.rehydrate()
})

export const saveCharacter = (character: Pasted) =>
  useCharacters.setState(({ added }) => ({
    added: added.some(({ id }) => id === character.id)
      ? added.map((each) => (each.id === character.id ? character : each))
      : [...added, character],
  }))
export const removeCharacter = (id: string) =>
  useCharacters.setState(({ added }) => ({ added: added.filter((each) => each.id !== id) }))
