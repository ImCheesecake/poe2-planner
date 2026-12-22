import { wrap } from 'comlink'
import PQueue from 'p-queue'
import { isStopped, type Question } from './pob'
import type { Answer, Operation } from './types'
import type { Opens, PobWorker } from './worker'

/** The numbers of the whole go before every list. */
const FIRST = 1e9
/** The table's own questions: its numbers, and the names of every skill's. */
const OF_THE_TABLE = new Set<Operation>(['try', 'boxes', 'numbers'])

/** Questions from one moment belong together. A later moment is a later round, and goes first. */
function countRounds() {
  let round = 0
  let isOpen = false
  return () => {
    if (!isOpen) {
      round++
      isOpen = true
      setTimeout(() => {
        isOpen = false
      })
    }
    return round
  }
}

/**
 * PoB2 does one thing at a time, so a click may not wait for a list you have left behind: what is asked last goes first,
 * and a long question that is running stops for it and runs again later.
 */
export function startEngine(opens: Opens) {
  const worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' })
  const api = wrap<PobWorker>(worker)
  const stopAsking = () => void api.stop()
  const queue = new PQueue({ concurrency: 1 })
  const roundNow = countRounds()
  const broken = Promise.withResolvers<never>()
  let running: number | null = null

  worker.addEventListener('error', () => {
    broken.reject(new Error('PoB2 could not start in this browser. Reload the page to try again.'))
  })
  const opened = queue.add(() => Promise.race([api.open(opens), broken.promise]))
  for (const promise of [opened, broken.promise]) promise.catch(() => {})

  async function run<O extends Operation>(
    question: Question,
    priority: number,
    signal?: AbortSignal
  ): Promise<Answer<O>> {
    const answer = await queue.add(
      async () => {
        signal?.throwIfAborted()
        await opened
        signal?.addEventListener('abort', stopAsking)
        running = priority
        try {
          return await Promise.race([api.ask(question), broken.promise])
        } finally {
          running = null
          signal?.removeEventListener('abort', stopAsking)
        }
      },
      { priority }
    )
    if (!isStopped(answer)) return answer as Answer<O>
    signal?.throwIfAborted()
    return run(question, priority, signal)
  }

  return {
    ask<O extends Operation>(question: Question & { op: O }, signal?: AbortSignal) {
      const priority = roundNow() + (OF_THE_TABLE.has(question.op) ? FIRST : 0)
      if (running !== null && running < priority) stopAsking()
      return run<O>(question, priority, signal)
    },
    close() {
      broken.reject(new Error('This character was closed.'))
      worker.terminate()
      queue.clear()
    },
  }
}
export type Engine = ReturnType<typeof startEngine>
