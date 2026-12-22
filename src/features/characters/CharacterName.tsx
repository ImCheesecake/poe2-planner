import { NameAndNote } from '@/components/NameAndNote'
import type { Character } from '@/stores/characters'

type About = Pick<Character, 'name' | 'class' | 'ascendancy' | 'level'>
/** Its level and what it is. A character without a name of its own is called after that already. */
export function sayAbout({ name, class: base, ascendancy, level }: About) {
  const kind = ascendancy || base
  return kind === name ? `Level ${level}` : `Level ${level} ${kind}`
}

export const CharacterName = ({
  character,
  nameClass,
}: {
  character: Character
  nameClass?: string
}) => <NameAndNote name={character.name} note={sayAbout(character)} nameClass={nameClass} />
