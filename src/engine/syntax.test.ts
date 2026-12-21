import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { createLuaJIT } from 'luajit-wasm'
import { expect, it } from 'vitest'
import { filesIn } from './pob'

const BUILT = new URL('./built/', import.meta.url)
const HOST = new URL('../../engine/host/', import.meta.url)
const read = (name: string, folder: URL) => readFileSync(new URL(name, folder))

/** Runs a script in the browser's LuaJIT and says what it answered. */
async function run(script: Uint8Array | string, files: [path: string, bytes: Uint8Array][] = []) {
  const lua = await createLuaJIT()
  for (const [path, bytes] of files) lua.mountFile(path, bytes)
  lua.mountFile('/host/page.lua', read('page.lua', HOST))
  lua.mountFile('/script.lua', script)
  lua.doStringSync('dofile("/host/page.lua")')
  try {
    return { answer: lua.callGlobal('start', '/script.lua') ?? '', problem: '' }
  } catch (problem) {
    return { answer: '', problem: (problem as Error).message }
  }
}

const READ_ALL = `local wrong, count = {}, 0
for path in io.lines("/list") do
  local loaded, why = loadfile(path)
  count = count + 1
  if not loaded then wrong[#wrong + 1] = why end
end
if #wrong > 0 then error(table.concat(wrong, "\\n"), 0) end
print('@@ANSWER "' .. count .. ' files"')`

it('reads every form of the new syntax PoB2 uses', async () => {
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
