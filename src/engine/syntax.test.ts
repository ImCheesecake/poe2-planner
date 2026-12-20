import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { expect, it } from 'vitest'
import makeLua from './built/lua.mjs'
import { filesIn } from './pob'

const BUILT = new URL('./built/', import.meta.url)
const HOST = new URL('../../engine/host/', import.meta.url)
const read = (name: string, folder: URL) => readFileSync(new URL(name, folder))

/** Runs a script in the browser's Lua, which reads LuaJIT's syntax, and says what it answered. */
async function run(script: Uint8Array | string, files: [path: string, bytes: Uint8Array][] = []) {
  let answer = ''
  let problem = ''
  const lua = await makeLua({
    wasmBinary: read('lua.wasm', BUILT),
    answer: (text) => {
      answer = text
    },
    failed: (text) => {
      problem = text
    },
    preRun: [],
  })
  for (const [path, bytes] of files) {
    lua.FS.mkdirTree(path.slice(0, path.lastIndexOf('/')))
    lua.FS.writeFile(path, bytes)
  }
  lua.FS.writeFile('/like.lua', read('like_luajit.lua', HOST))
  lua.FS.writeFile('/script.lua', script)
  lua.ccall('start', 'number', ['string', 'string'], ['/like.lua', '/script.lua'])
  return { answer, problem }
}

const READ_ALL = `local wrong, count = {}, 0
for path in io.lines("/list") do
  local loaded, why = loadfile(path)
  count = count + 1
  if not loaded then wrong[#wrong + 1] = why end
end
if #wrong > 0 then error(table.concat(wrong, "\\n"), 0) end
print('@@ANSWER "' .. count .. ' files"')`

it('reads every form of the new syntax the way LuaJIT does', async () => {
  const { answer, problem } = await run(read('syntax.lua', HOST))
  expect(problem).toBe('')
  expect(answer).toContain('every form works')
})

it('reads every Lua file of PoB2 and of the engine', async () => {
  // lua53_ops.lua is for another Lua, and PoB2 leaves it alone here.
  const files = [...filesIn(gunzipSync(read('pob.bin', BUILT)))].filter(
    ([path]) => path.endsWith('.lua') && !path.endsWith('lua53_ops.lua')
  )
  const list = new TextEncoder().encode(files.map(([path]) => path).join('\n'))
  const { answer, problem } = await run(READ_ALL, [...files, ['/list', list]])
  expect(problem).toBe('')
  expect(answer).toBe(`"${files.length} files"`)
}, 60_000)
