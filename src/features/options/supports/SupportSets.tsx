import { useBuild } from '@/build/build'
import { GemPicture } from '@/components/Sprite'
import { isWorseThan, sayWait } from '@/domain/situations'
import { sayShortage, sentences } from '@/domain/words'
import { putSet, type Socket } from '@/domain/sockets'
import { supportsOn, type Test } from '@/domain/tests'
import type { SupportSet } from '@/engine/types'
import { ComingGroup, OptionGroup } from '../list/OptionGroup'
import { OptionRow } from '../list/OptionRow'
import { usePutSupport } from './usePutSupport'

interface SupportSetsProps {
  skill: string
  sockets: Socket[]
  /** What you test, without the supports of this skill. */
  bare: Test[]
  open?: Socket
  /** The number the sets are the best by. */
  rankedBy: string
  /** They are measured once every support that fits is. */
  isWaiting: boolean
  sets: { answers: { best?: SupportSet[] }[]; isDone: boolean; percent: number; error?: string }
}
/** The supports that are best together, for all sockets at once. */
export function SupportSets({
  skill,
  sockets,
  sets,
  rankedBy,
  isWaiting,
  ...rest
}: SupportSetsProps) {
  const { names } = useBuild()
  const title = sockets.length === 1 ? 'Best support' : `Best sets of ${sockets.length}`
  if (sets.error) return null
  if (!sets.isDone)
    return (
      <ComingGroup title={title}>
        {isWaiting
          ? 'Measured once the list below is done.'
          : `Measuring which supports are best together: ${sets.percent}%.`}
      </ComingGroup>
    )
  return (
    <OptionGroup title={title} note={`By ${names.sayName(rankedBy)}.`}>
      {(sets.answers.at(-1)?.best ?? []).map((set) => (
        <SetRow key={set.gems.map(({ id }) => id).join()} {...{ skill, sockets, set, ...rest }} />
      ))}
    </OptionGroup>
  )
}

interface SetRowProps extends Omit<SupportSetsProps, 'sets' | 'isWaiting' | 'rankedBy'> {
  set: SupportSet
}
/** Says which supports it takes out, and what it does in a situation one of them waits for. */
function SetRow({ skill, sockets, set, bare, open }: SetRowProps) {
  const { gems, waits, short = [] } = set
  const { tests, picked } = useBuild()
  const { change } = usePutSupport(skill, open)
  const has = (id?: string) => gems.some((gem) => gem.id === id)
  const filled = sockets.filter(({ gem }) => gem)
  const isIn = filled.length === gems.length && filled.every(({ gem }) => has(gem?.id))
  const isYours = isIn && !supportsOn(tests, skill).length
  const lost = sockets.flatMap(({ own }) => (own && !has(own.id) ? [own.name] : []))
  const damage = picked.map((id) => set.diff?.[id]).find((value) => value !== undefined)
  const worse = waits?.filter((wait) => isWorseThan(wait, damage)) ?? []
  const better = waits?.filter((wait) => !worse.includes(wait)) ?? []
  return (
    <OptionRow
      isSet
      name={gems.map(({ name }) => name).join(', ')}
      picture={gems.map(({ id, name }) => (
        <GemPicture key={id} name={name} className="size-6.5" />
      ))}
      moves={set}
      state={isIn ? 'tested' : undefined}
      side={isYours ? 'Yours' : isIn && 'Testing'}
      warn={sentences([
        ...worse.map((wait) => `But ${sayWait(wait)}.`),
        short.length > 0 && `${sayShortage(short)}.`,
      ])}
      notes={[
        ...better.map((wait) => `${sayWait(wait)}.`),
        ...(lost.length ? [`Takes out ${lost.join(', ')}.`] : []),
      ]}
      onPick={isYours ? undefined : () => change(isIn ? bare : putSet(tests, skill, sockets, gems))}
    />
  )
}
