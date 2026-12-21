import { useMemo, type ReactNode } from 'react'
import { useNumbersWith } from '@/build/answers'
import { useBuild } from '@/build/build'
import type { Test } from '@/domain/tests'
import { idsNotIn, MeasuredFromContext } from './list'

/** The rows in here are measured with these tests. A row would replace the ones that aren't among them. */
export function MeasuredWith({ tests, children }: { tests: Test[]; children: ReactNode }) {
  const { tests: all } = useBuild()
  const base = useNumbersWith(tests)?.after
  const gone = idsNotIn(all, tests).join(' ')
  const measured = useMemo(
    () => ({
      base,
      makePreview: (name: string, diff?: Record<string, number>) =>
        base && { name, diff, from: base, gone: gone ? gone.split(' ') : [] },
    }),
    [base, gone]
  )
  return <MeasuredFromContext value={measured}>{children}</MeasuredFromContext>
}
