import { mainSkillOf } from '@/build/questions'
import { NameAndNote } from '@/components/NameAndNote'
import type { Character } from '@/stores/characters'
import { usePlan, type Plan } from '@/stores/plans'

/** Its level, and the main skill you picked or else the one the build names. */
export const sayAbout = (character: Character, plan: Plan) =>
  [`Level ${character.level}`, mainSkillOf(character, plan)].filter(Boolean).join(', ')

export function CharacterName({
  character,
  nameClass,
}: {
  character: Character
  nameClass?: string
}) {
  const plan = usePlan(character.id)
  return (
    <NameAndNote name={character.name} note={sayAbout(character, plan)} nameClass={nameClass} />
  )
}
