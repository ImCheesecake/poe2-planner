import { startEngine, type Engine } from './engine'
import type { Opens } from './worker'

/** Each one takes about 400 MB, so only the last two characters stay open. */
const STAY_OPEN = 2
const engines = new Map<string, Engine>()

export function engineFor(id: string, opens: Opens) {
  const engine = engines.get(id) ?? startEngine(opens)
  engines.delete(id)
  engines.set(id, engine)
  for (const old of [...engines.keys()].slice(0, -STAY_OPEN)) closeEngine(old)
  return engine
}

export function closeEngine(id: string) {
  engines.get(id)?.close()
  engines.delete(id)
}
