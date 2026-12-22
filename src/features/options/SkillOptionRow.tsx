import { useBuild } from '@/build/build'
import { GemPicture } from '@/components/Sprite'
import { CAUTION } from '@/domain/game'
import { saySetOut, sayShortage, sentences } from '@/domain/words'
import type { SkillOption } from '@/engine/types'
import { TextCard } from '@/features/card/Card'
import { OptionRow } from './list/OptionRow'

const whole = (value: number) => Math.round(value).toLocaleString('en-US')

/** What it does itself, when no column says that. */
function sayOwnDamage({ damage, per, minion }: SkillOption, isInColumn: boolean) {
  if (damage) return !isInColumn && `Does ${whole(damage)} damage a ${per} itself.`
  return !!minion && `One of its minions does ${whole(minion)} damage a second.`
}
interface ListState {
  /** The weapon set the list counts with, and the one you have out. */
  listSet?: number
  chosen: number
}
function warningFor(
  { name, short, diff, weapons, set }: SkillOption,
  { listSet, chosen }: ListState
) {
  return sentences([
    !!set && !!listSet && set !== listSet && saySetOut(set, chosen, name),
    CAUTION[name] && `${CAUTION[name]}.`,
    !!short?.length && `${sayShortage(short)}.`,
    !diff && weapons && `Needs ${weapons}.`,
  ])
}

interface SkillOptionRowProps {
  skill: SkillOption
  isTested: boolean
  /** A column shows its damage. */
  isInColumn?: boolean
  /** The weapon set the list counts with. */
  listSet?: number
  /** How its own numbers start: they need no name in its row. */
  own?: string
  onPick: () => void
}
export function SkillOptionRow({
  skill,
  isTested,
  isInColumn = false,
  listSet,
  own,
  onPick,
}: SkillOptionRowProps) {
  const { setup } = useBuild()
  const { name, level, text } = skill
  return (
    <OptionRow
      name={name}
      picture={<GemPicture name={name} className="size-8.5" />}
      moves={skill}
      own={own}
      // Measured against an empty place it does something, which can be what the one it replaces did.
      ifStill="None of your numbers change."
      state={isTested ? 'tested' : undefined}
      side={isTested ? 'Testing' : `Level ${level}`}
      warn={warningFor(skill, { listSet, chosen: setup.set })}
      text={sentences([sayOwnDamage(skill, isInColumn), text])}
      card={<TextCard look="gem" name={name} about={`Level ${level}`} lines={[text]} />}
      onPick={onPick}
    />
  )
}
