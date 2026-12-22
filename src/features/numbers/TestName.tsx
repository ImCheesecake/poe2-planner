import { cn } from 'cn'
import { useBuild } from '@/build/build'
import type { Values } from '@/domain/numbers'
import { isSupport, supportsOn, type Test } from '@/domain/tests'
import { socketOfTest } from '@/domain/sockets'
import type { Measurement } from '@/engine/types'
import { useSocketName, useTree } from '@/features/tree/tree-context'
import { changePage, type Selection } from '@/stores/page'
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

interface TestNameProps {
  test: Test
  measured?: Measurement
  diff?: Values
}
/** The name of a test in the table. A click opens the place where you can change it. */
export function TestName({ test, measured, diff }: TestNameProps) {
  const { tests, main, numbers, isCurrent, error } = useBuild()
  const { mapRef, state } = useTree()
  const socketName = useSocketName()
  const { change } = test
  const damage = numbers && diff?.[`${numbers.prefix}damage`]
  const about = describeTest(test, { main, measured, damage, socketName })
  const note = measured?.error ?? (error ? 'not measured' : isCurrent ? about : 'measuring')

  const open = () => {
    const isNode = change.kind === 'take' || change.kind === 'refund'
    changePage({ view: isNode ? 'tree' : 'test', selection: placeOf(test, tests) })
    const node = isNode && state?.model.nodes.get(change.id)
    if (node) mapRef.current?.goTo(node)
  }
  return (
    <button
      type="button"
      title={note}
      onClick={open}
      className={cn(
        'max-w-full text-left hover:text-white',
        measured?.error ? 'whitespace-normal' : 'truncate'
      )}
    >
      {test.name}{' '}
      <span className={cn('text-sm', measured?.error ? 'text-worse' : 'text-muted-foreground')}>
        {note}
      </span>
    </button>
  )
}
