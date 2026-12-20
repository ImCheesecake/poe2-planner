import { useBuild } from '@/build/build'
import { GemPicture } from '@/components/Sprite'
import { CAUTION } from '@/domain/game'
import { isOtherDamage, type Stats } from '@/domain/stats'
import { sayShortage, sentences } from '@/domain/words'
import type { SkillOption } from '@/engine/types'
import { TextCard } from '@/features/card/Card'
import { OptionRow } from './list/OptionRow'

const whole = (value: number) => Math.round(value).toLocaleString('en-US')

/** What it does itself, when the column doesn't say that. */
function sayOwnDamage({ damage, per, minion }: SkillOption, isInColumn: boolean) {
  if (damage) return !isInColumn && `Does ${whole(damage)} damage a ${per} itself.`
  return !!minion && `One of its minions does ${whole(minion)} damage a second.`
}
function warningFor({ name, short, diff, weapons }: SkillOption, now?: Stats) {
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
  instead?: string
  isTested: boolean
  onPick: () => void
}
export function SkillOptionRow({ skill, instead, isTested, onPick }: SkillOptionRowProps) {
  const { setup, numbers } = useBuild()
  const { name, level, text, diff, per } = skill
  const now = numbers?.now
  const isMain = instead === setup.skill
  const isOther = !!now && isOtherDamage({ per }, now)
  return (
    <OptionRow
      name={name}
      picture={<GemPicture name={name} className="size-8.5" />}
      diff={isMain && isOther ? { ...diff, damage: 0 } : diff}
      state={isTested ? 'tested' : undefined}
      side={isTested ? 'Testing' : `Level ${level}`}
      warn={warningFor(skill, now)}
      text={sentences([sayOwnDamage(skill, isMain && !isOther), text])}
      card={<TextCard look="gem" name={name} about={`Level ${level}`} lines={[text]} />}
      onPick={onPick}
    />
  )
}
