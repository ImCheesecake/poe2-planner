import { useBuild } from '@/build/build'
import { ToggleButtons } from '@/components/ToggleButtons'
import { nameAct } from '@/domain/game'
import { lowerFirst } from '@/domain/words'
import { changePlan } from '@/stores/plans'

/** Asks for the act while its level and its quest rewards say different ones. The answer stays with the character. */
export function WhichAct() {
  const { character, me, plan, numbers } = useBuild()
  const guess = numbers?.actGuess
  if (!guess || plan.act) return null
  const { level, rewards } = guess
  const ofRewards =
    rewards > 1
      ? `your quest rewards fit ${lowerFirst(nameAct(rewards))}`
      : 'no quest reward says so'
  return (
    <div className="flex flex-col gap-1.5 pb-2">
      <p className="text-sm">
        Which act are you in? It decides your resistances. Level {me.level} fits{' '}
        {lowerFirst(nameAct(level))}, {ofRewards}.
      </p>
      <ToggleButtons
        label="Which act are you in?"
        value={null}
        onChange={(act) => changePlan(character.id, { act: Number(act) })}
        choices={[rewards, level].map((act) => ({ value: String(act), label: nameAct(act) }))}
      />
      <p className="text-sm text-muted-foreground">
        Counted as {lowerFirst(nameAct(numbers.act))} until you pick. Another act is under Counted
        against.
      </p>
    </div>
  )
}
