import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export interface Character {
  id: string
  /** Another one after every new code. */
  version: string
  code: string
  name: string
  class: string
  ascendancy: string
  /** Level and main skill. */
  about: string
  time: number
  /** Its page on poe.ninja. */
  link?: string
  /** It comes with the page, and gets its new imports by itself. */
  isImport?: boolean
  /** Words to look for on its tree. */
  words?: string[]
}

interface Characters {
  added: Character[]
}
/** The characters that came as a code. They stay in this browser. */
export const useCharacters = create<Characters>()(
  persist((): Characters => ({ added: [] }), { name: 'poe2-planner.characters' })
)
/** Another tab can have added one in the meantime. */
addEventListener('storage', ({ key }) => {
  if (key === useCharacters.persist.getOptions().name) void useCharacters.persist.rehydrate()
})

export const saveCharacter = (character: Character) =>
  useCharacters.setState(({ added }) => ({
    added: added.some(({ id }) => id === character.id)
      ? added.map((each) => (each.id === character.id ? character : each))
      : [...added, character],
  }))
export const removeCharacter = (id: string) =>
  useCharacters.setState(({ added }) => ({ added: added.filter((each) => each.id !== id) }))
