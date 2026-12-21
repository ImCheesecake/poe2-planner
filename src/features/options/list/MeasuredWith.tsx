import type { ReactNode } from 'react'
import { useNumbersWith } from '@/build/answers'
import type { Test } from '@/domain/tests'
import { MeasuredFromContext } from './list'

interface MeasuredWithProps {
  tests: Test[]
  /** The skill the rows are measured on, when that isn't the main one. */
  about?: string
  children: ReactNode
}
/** The rows in here are measured with these tests. */
export function MeasuredWith({ tests, about, children }: MeasuredWithProps) {
  const base = useNumbersWith(tests, about)?.after
  return <MeasuredFromContext value={{ base }}>{children}</MeasuredFromContext>
}
