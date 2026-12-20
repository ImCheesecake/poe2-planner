import { useMemo, type ReactNode } from 'react'
import { useNumbersWith } from '@/build/answers'
import { useBuild } from '@/build/build'
import type { Test } from '@/domain/tests'
import { idsNotIn, PreviewContext, type MakePreview } from './list'

/** The rows in here are measured with these tests. A row would replace the ones that aren't among them. */
export function MeasuredWith({ tests, children }: { tests: Test[]; children: ReactNode }) {
  const { tests: all } = useBuild()
  const from = useNumbersWith(tests)?.after
  const gone = idsNotIn(all, tests).join(' ')
  const preview = useMemo(
    (): MakePreview => (name, diff) =>
      from && { name, diff, from, gone: gone ? gone.split(' ') : [] },
    [from, gone]
  )
  return <PreviewContext value={preview}>{children}</PreviewContext>
}
