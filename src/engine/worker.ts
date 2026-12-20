import { expose } from 'comlink'
import { unpackCode } from '@/domain/pob-code'
import makeLua from './built/lua.mjs'
import packAddress from './built/pob.bin?url'
import { openPob, type Pob, type Question } from './pob'

let pob: Pob | undefined
let shouldStop = false

async function loadPack() {
  const response = await fetch(packAddress)
  if (!response.ok) throw new Error(`PoB2 didn't load (${response.status}).`)
  return response.arrayBuffer()
}

/** Keeps one character open in PoB2, next to the page, so the page never waits for a calculation. */
const worker = {
  async open(code: string) {
    const loading = loadPack()
    const [build, pack] = await Promise.all([unpackCode(code), loading])
    pob = await openPob({ makeLua, pack, build })
  },
  ask(question: Question) {
    if (!pob) throw new Error('PoB2 has no character open.')
    shouldStop = false
    return pob.ask(question, () => shouldStop)
  },
  /** The question that is running answers that it stopped. */
  stop() {
    shouldStop = true
  },
}
export type PobWorker = typeof worker
expose(worker)
