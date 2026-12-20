import type makeLuaType from './built/lua.mjs'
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
  makeLua: typeof makeLuaType
  wasmBinary?: Uint8Array
  /** PoB2 and the engine, see tools/pack.py. */
  pack: ArrayBuffer
  build: Build
}
export interface Pob {
  ask: (question: Question, shouldStop?: () => boolean) => Promise<AnyAnswer>
}

/** What engine/lib.lua opens. An import is a file, like the one PoB2 writes. */
function requestFor(files: { writeFile: (path: string, text: string) => void }, build: Build) {
  if ('xml' in build) return { code: build.xml, profile: { skills: [], pob_config: {} } }
  files.writeFile('/import.json', JSON.stringify(build.imported))
  return {
    character: '/import.json',
    main: build.main,
    profile: { skills: [], pob_config: build.options, metric: build.metric },
  }
}

/** PoB2 with one character open. */
export async function openPob({ makeLua, wasmBinary, pack, build }: Options): Promise<Pob> {
  const files = filesIn(await unzip(pack))
  let answer = ''
  let problem = ''
  const lua = await makeLua({
    wasmBinary,
    answer: (text) => {
      answer = text
    },
    failed: (text) => {
      problem = text
    },
    preRun: [
      ({ ENV }) => {
        Object.assign(ENV, { POE2_LUA: '/engine', POE2_REQUEST: '/request.json' })
      },
    ],
  })
  for (const [path, bytes] of files) {
    lua.FS.mkdirTree(path.slice(0, path.lastIndexOf('/')))
    lua.FS.writeFile(path, bytes, { canOwn: true })
  }
  lua.FS.writeFile('/request.json', JSON.stringify(requestFor(lua.FS, build)))
  lua.FS.chdir('/pob')

  /** PoB2 stops now and then to give others a turn. Then there is no answer yet. */
  const run = (name: 'start' | 'ask', values: string[]) => {
    answer = problem = ''
    const waits = lua.ccall(
      name,
      'number',
      values.map(() => 'string' as const),
      values
    )
    if (problem || (!answer && !waits)) throw new Error(problem || 'PoB2 stopped.')
    return answer
  }
  const toTheEnd = async (first: string, shouldStop: () => boolean) => {
    let text = first
    while (!text) {
      // oxlint-disable-next-line no-await-in-loop -- PoB2 works in steps, and the page gets a turn between two
      await new Promise((resolve) => setTimeout(resolve))
      text = run('ask', [shouldStop() ? 'stop' : 'go on'])
    }
    const said = JSON.parse(text) as AnyAnswer | { error: string }
    if ('error' in said && said.error) throw new Error(said.error)
    return said as AnyAnswer
  }
  await toTheEnd(run('start', ['/host/like_luajit.lua', '/engine/trial.lua']), never)
  return {
    ask: (question, shouldStop = never) =>
      toTheEnd(run('ask', [JSON.stringify(question)]), shouldStop),
  }
}
