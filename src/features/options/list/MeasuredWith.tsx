import type { ReactNode } from 'react'
import { useNumbersWith } from '@/build/answers'
import type { Test } from '@/domain/tests'
import { MeasuredFromContext } from './list'

/** The rows in here are measured with these tests. */
export function MeasuredWith({ tests, children }: { tests: Test[]; children: ReactNode }) {
  const base = useNumbersWith(tests)?.after
  return <MeasuredFromContext value={{ base }}>{children}</MeasuredFromContext>
}
