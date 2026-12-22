import { cn } from 'cn'
import { XIcon } from 'lucide-react'
import { useBuild, useChangeTests } from '@/build/build'
import { PanelHeader, Status } from '@/components/Panel'
import { Button } from '@/components/ui/button'
import { subtract, type Values } from '@/domain/numbers'
import { stop, type Test } from '@/domain/tests'
import type { Measurement, Numbers } from '@/engine/types'
import { problemsOf } from '@/features/numbers/problems'
import { TestName } from '@/features/numbers/TestName'
import { Effects } from '@/features/options/list/Effects'

const MOST_MOVES = 4

/** What you test, each with what it does next to the others, and what it breaks. */
export function Changes() {
  const build = useBuild()
  const { tests, numbers, isCurrent } = build
  const changeTests = useChangeTests()
  return (
    <section aria-label="Your changes" className="panel">
      <PanelHeader title="Your changes" className={cn(!tests.length && 'mb-0')}>
        {tests.length > 0 && (
          <Button variant="testing" size="sm" className="ml-auto" onClick={() => changeTests([])}>
            Stop all
          </Button>
        )}
      </PanelHeader>
      <Status className="pb-1 text-worse">{problemsOf(build)}</Status>
      {tests.length === 0 && (
        <p className="text-sm text-muted-foreground">
          Nothing yet. Pick an item, a skill or a node, then something to put in its place. This
          sheet shows your character before and after.
        </p>
      )}
      <ul className="divide-y">
        {tests.map((test, index) => (
          <ChangeRow
            key={test.id}
            test={test}
            measured={isCurrent ? numbers?.changes[index] : undefined}
          />
        ))}
      </ul>
    </section>
  )
}

const damageIn = (diff: Values = {}) => Object.keys(diff).filter((id) => id.endsWith('|damage'))

/** What a change is worth next to the others you test. */
function diffOf(numbers: Numbers, { without, per }: Measurement, infoOf: InfoOf) {
  if (!without) return undefined
  const diff = subtract(numbers.after, without, infoOf)
  // One hit is no difference from damage a second.
  if (per && per !== numbers.per.after) delete diff[`${numbers.prefix}damage`]
  return diff
}
type InfoOf = Parameters<typeof subtract>[2]

function ChangeRow({ test, measured }: { test: Test; measured?: Measurement }) {
  const { tests, numbers, names, picked } = useBuild()
  const changeTests = useChangeTests()
  const diff: Values | undefined =
    numbers && measured ? diffOf(numbers, measured, names.infoOf) : undefined
  return (
    <li className={cn('flex items-start gap-1 py-1.5', !measured && 'opacity-55')}>
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <TestName test={test} measured={measured} diff={diff} />
        {diff && (
          <Effects
            change={{ diff }}
            before={measured?.without ?? {}}
            first={[...damageIn(diff), ...picked]}
            most={MOST_MOVES}
            ifStill="Changes no number PoB2 shows."
          />
        )}
      </div>
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label={`Stop testing ${test.name}`}
        onClick={() => changeTests(stop(tests, test))}
      >
        <XIcon />
      </Button>
    </li>
  )
}
