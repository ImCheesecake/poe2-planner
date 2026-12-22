import { cn } from 'cn'
import { useBuild } from '@/build/build'
import type { Values } from '@/domain/numbers'
import { isSupport, supportsOn, type Test } from '@/domain/tests'
import { socketOfTest } from '@/domain/sockets'
import type { Measurement } from '@/engine/types'
import { useSocketName, useTree } from '@/features/tree/tree-context'
import { openView, usePage, type Selection } from '@/stores/page'
import { openPlace } from '@/features/options/open-place'
import { describeTest } from './describe-test'

/** Where you can change a test. */
function placeOf(test: Test, tests: Test[]): Selection | null {
  if (isSupport(test)) {
    const { skill } = test.change
    return { kind: 'supports', skill, socket: socketOfTest(test, supportsOn(tests, skill)) }
  }
  const { change, name } = test
  if (change.kind === 'item') return { kind: 'item', slot: change.slot }
  if (change.kind === 'skill')
    return change.instead
      ? { kind: 'skill', instead: change.instead }
      : { kind: 'extraSkill', tested: name }
  return null
}

/** What a change does to the damage of one skill. */
const damageIn = (diff: Values = {}, skill: string) =>
  diff[Object.keys(diff).find((id) => id.startsWith(`${skill}|`) && id.endsWith('|damage')) ?? '']

interface TestNameProps {
  test: Test
  measured?: Measurement
  diff?: Values
}
/** The name of a test in the table. A click opens the place where you can change it. */
export function TestName({ test, measured, diff }: TestNameProps) {
  const { tests, isCurrent, error } = useBuild()
  const { mapRef, state } = useTree()
  const socketName = useSocketName()
  const { change } = test
  const damage = isSupport(test) ? damageIn(diff, test.change.skill) : undefined
  const about = describeTest(test, { measured, damage, socketName })
  const note = measured?.error ?? (error ? 'not measured' : isCurrent ? about : 'measuring')

  const open = () => {
    const place = placeOf(test, tests)
    if (place) return openPlace(place)
    if (usePage.getState().view !== 'tree') openView('tree')
    const node = 'id' in change && state?.model.nodes.get(change.id)
    if (node) mapRef.current?.goTo(node)
  }
  return (
    <button
      type="button"
      title={note}
      onClick={open}
      className="min-w-0 text-left leading-tight whitespace-normal hover:text-white"
    >
      {test.name}{' '}
      <span className={cn('text-sm', measured?.error ? 'text-worse' : 'text-muted-foreground')}>
        {note}
      </span>
    </button>
  )
}
