import { useBuild } from '@/build/build'
import { GemPicture } from '@/components/Sprite'
import { CAUTION } from '@/domain/game'
import type { Values } from '@/domain/numbers'
import { sayShortage, sentences } from '@/domain/words'
import type { SkillOption } from '@/engine/types'
import { TextCard } from '@/features/card/Card'
import { OptionRow } from './list/OptionRow'

const whole = (value: number) => Math.round(value).toLocaleString('en-US')

/** What it does itself, when no column says that. */
function sayOwnDamage({ damage, per, minion }: SkillOption, isInColumn: boolean) {
  if (damage) return !isInColumn && `Does ${whole(damage)} damage a ${per} itself.`
  return !!minion && `One of its minions does ${whole(minion)} damage a second.`
}
function warningFor({ name, short, diff, weapons }: SkillOption, now?: Values) {
  const taken = diff?.SpiritUnreserved ?? 0
  const left = (now?.SpiritUnreserved ?? 0) + taken
  return sentences([
    CAUTION[name] && `${CAUTION[name]}.`,
    !!short?.length && `${sayShortage(short)}.`,
    taken < 0 && left < 0 && `You are ${whole(-left)} Spirit short.`,
    !diff && weapons && `Needs ${weapons}.`,
  ])
}

interface SkillOptionRowProps {
  skill: SkillOption
  isTested: boolean
  /** A column shows its damage. */
  isInColumn?: boolean
  onPick: () => void
}
export function SkillOptionRow({
  skill,
  isTested,
  isInColumn = false,
  onPick,
}: SkillOptionRowProps) {
  const { numbers } = useBuild()
  const { name, level, text } = skill
  return (
    <OptionRow
      name={name}
      picture={<GemPicture name={name} className="size-8.5" />}
      moves={skill}
      state={isTested ? 'tested' : undefined}
      side={isTested ? 'Testing' : `Level ${level}`}
      warn={warningFor(skill, numbers?.now)}
      text={sentences([sayOwnDamage(skill, isInColumn), text])}
      card={<TextCard look="gem" name={name} about={`Level ${level}`} lines={[text]} />}
      onPick={onPick}
    />
  )
}
