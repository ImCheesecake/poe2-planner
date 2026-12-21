import type { LuaJITEngine } from 'luajit-wasm'
import type { Answer, Asked, Operation } from './types'

const STOPPED = { stopped: true }
export type Stopped = typeof STOPPED
export type Question = { [O in Operation]: { op: O } & Asked<O> }[Operation]
type AnyAnswer = Answer<Operation> | Stopped

export const isStopped = (answer: AnyAnswer): answer is Stopped => 'stopped' in answer
const never = () => false

async function unzip(packed: ArrayBuffer) {
  const stream = new Blob([packed]).stream().pipeThrough(new DecompressionStream('gzip'))
  return new Uint8Array(await new Response(stream).arrayBuffer())
}

/** tools/pack.py writes one line with the path and length of every file, then all of them in a row. */
export function* filesIn(pack: Uint8Array): Generator<[path: string, bytes: Uint8Array]> {
  const firstLine = pack.indexOf('\n'.charCodeAt(0))
  const index = JSON.parse(new TextDecoder().decode(pack.subarray(0, firstLine))) as [
    string,
    number,
  ][]
  let start = firstLine + 1
  for (const [path, size] of index) {
    yield [path, pack.subarray(start, start + size)]
    start += size
  }
}

/** GGG's answer to an import in PoB2, with the PoB2 options that character is measured with. */
export interface Imported {
  imported: object
  options: Record<string, string | number | boolean>
  /** The skill the build is about. A code says it, an import doesn't. */
  main: string
  /** PoB2's number for damage. AverageDamage is one hit, for skills a cooldown holds back, like traps. */
  metric: string
}
/** What PoB2 opens: the text inside a PoB code, or an import. */
export type Build = { xml: string } | Imported

interface Options {
  lua: LuaJITEngine
  /** PoB2 and the engine, see tools/pack.py. */
  pack: ArrayBuffer
  build: Build
}
export interface Pob {
  ask: (question: Question, shouldStop?: () => boolean) => Promise<AnyAnswer>
}

/** What engine/lib.lua opens. An import is a file, like the one PoB2 writes. */
function requestFor(lua: LuaJITEngine, build: Build) {
  if ('xml' in build) return { code: build.xml, profile: { skills: [], pob_config: {} } }
  lua.mountFile('/import.json', JSON.stringify(build.imported))
  return {
    character: '/import.json',
    main: build.main,
    profile: { skills: [], pob_config: build.options, metric: build.metric },
  }
}

/** PoB2 with one character open, in LuaJIT. engine/host/page.lua runs the engine there. */
export async function openPob({ lua, pack, build }: Options): Promise<Pob> {
  for (const [path, bytes] of filesIn(await unzip(pack))) lua.mountFile(path, bytes, { own: true })
  lua.mountFile('/request.json', JSON.stringify(requestFor(lua, build)))
  lua.chdir('/pob')
  lua.doStringSync('dofile("/host/page.lua")')

  /** PoB2 stops now and then to give others a turn. Then there is no answer yet. */
  const toTheEnd = async (first: string, shouldStop: () => boolean) => {
    let text = first
    while (!text) {
      // oxlint-disable-next-line no-await-in-loop -- PoB2 works in steps, and the page gets a turn between two
      await new Promise((resolve) => setTimeout(resolve))
      text = lua.callGlobal('ask', shouldStop() ? 'stop' : 'go on') ?? ''
    }
    const said = JSON.parse(text) as AnyAnswer | { error: string }
    if ('error' in said && said.error) throw new Error(said.error)
    return said as AnyAnswer
  }
  await toTheEnd(lua.callGlobal('start', '/engine/trial.lua') ?? '', never)
  return {
    ask: (question, shouldStop = never) =>
      toTheEnd(lua.callGlobal('ask', JSON.stringify(question)) ?? '', shouldStop),
  }
}
