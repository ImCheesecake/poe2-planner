import type { Moves } from '@/engine/types'
import type { Names } from './names'
import { parseId, prefixOf, writeChange, type NumberInfo, type SkillPart } from './numbers'

const moved = (names: Names, diff: Record<string, number>) => (id: string) => {
  const info = names.infoOf(id)
  return !!info && !!writeChange(info, diff[id]).text
}

const isSame = (a?: number, b?: number) =>
  a !== undefined && b !== undefined && Math.abs(a - b) <= 1e-9 * Math.max(Math.abs(a), Math.abs(b))

/** A number of a part that moved exactly as one asked about of that part, like DoT DPS where all damage is over time. */
const movedAsAsked =
  (diff: Record<string, number>, first: string[], names: Names) => (id: string) =>
    !first.includes(id) &&
    first.some(
      (other) => names.whoseOf(other) === names.whoseOf(id) && isSame(diff[id], diff[other])
    )

/** A share of a pool that stays the same says what its amount says, so one of them goes: the one not asked for. */
function withoutShares(ids: string[], first: string[], names: Names, diff: Record<string, number>) {
  const gone = new Set<string>()
  for (const id of ids) {
    const share = names.infoOf(id)?.share
    if (!share || !ids.includes(share.of) || moved(names, diff)(share.pool)) continue
    if (first.includes(id) && first.includes(share.of)) continue
    gone.add(first.includes(id) ? share.of : id)
  }
  return ids.filter((id) => !gone.has(id))
}

/**
 * PoB2 works out a minion's defences in twenty steps, like the hit taken of each damage type and the hits before death.
 * When one moves that its sidebar shows for you, like the effective hit pool, that says it, and the steps go.
 */
function withoutSteps(ids: string[], names: Names) {
  const isResult = (id: string) => !!names.infoOf(id)?.sidebar
  const ofMinions = ids.filter((id) => parseId(id).minion)
  const said = new Set(ofMinions.filter(isResult).map(names.whoseOf))
  return ids.filter((id) => !ofMinions.includes(id) || isResult(id) || !said.has(names.whoseOf(id)))
}

/**
 * The numbers a change moves that are worth saying, in order: the ones asked for, the ones worked out here, then the ones
 * PoB2's own tooltip would show. Each once. PoB2's tooltip has nothing about some skills, like the life a remnant gives:
 * of a part of a skill it says nothing about, and nothing was asked about, it is every number of the Calcs tab that moved.
 * When it says nothing at all, it is every number that moved. What it asks of your attributes comes only when asked for:
 * a row says it when you have too few.
 */
function worthSaying({ diff = {}, shown = [] }: Moves, first: string[], names: Names) {
  const hasMoved = moved(names, diff)
  const isWorthIt = (id: string) =>
    hasMoved(id) && (first.includes(id) || names.infoOf(id)?.price !== 'attributes')
  const derived = Object.keys(diff).filter((id) => names.infoOf(id)?.derived)
  const found = [...new Set([...first, ...derived, ...shown])].filter(isWorthIt)
  const said = new Set([...found, ...first].map(names.whoseOf))
  const rest = Object.keys(diff)
    .filter(
      (id) =>
        !found.includes(id) &&
        (!found.length || (names.whoseOf(id) && !said.has(names.whoseOf(id))))
    )
    .filter(isWorthIt)
    .toSorted(names.byCatalogue)
  return withoutShares([...found, ...withoutSteps(rest, names)], first, names, diff)
}

/** What a change says next to the ones asked for: the numbers worth saying, less those that moved as one of them. */
export const movesOf = (moves: Moves, first: string[], names: Names) =>
  worthSaying(moves, first, names).filter((id) => !movedAsAsked(moves.diff ?? {}, first, names)(id))

/**
 * The numbers more than half of the rows that move anything move, besides these, in the order of PoB2's catalogue. Each
 * row says them as it does under these columns, also where one moved as much as a column: it is worth a column of its own.
 */
export function commonMoves(rows: Moves[], besides: string[], names: Names) {
  const moving = rows.map((row) => worthSaying(row, besides, names)).filter((ids) => ids.length)
  const counts = new Map<string, number>()
  for (const ids of moving)
    for (const id of ids) if (!besides.includes(id)) counts.set(id, (counts.get(id) ?? 0) + 1)
  return [...counts]
    .filter(([, rowsOf]) => rowsOf * 2 > moving.length)
    .map(([id]) => id)
    .toSorted(names.byCatalogue)
}

/** Both changes as they are written, with the digits of the one that has fewest. */
function writtenAlike(a: string, b: string, names: Names, diff: Record<string, number> = {}) {
  const infoA = names.infoOf(a)
  const infoB = names.infoOf(b)
  if (!infoA || !infoB) return undefined
  const digits = Math.min(infoA.digits, infoB.digits)
  const written = (info: NumberInfo, id: string) => writeChange({ ...info, digits }, diff[id]).text
  return { a: written(infoA, a), b: written(infoB, b) }
}

/** Whether a change says the same of these two numbers. */
export function saysTheSame(a: string, b: string, names: Names, diff?: Record<string, number>) {
  const both = writtenAlike(a, b, names, diff)
  return !!both && both.a === both.b
}

/**
 * The numbers that say the same as one before them in more than half of the rows that move either, with that one: a leech
 * rate and a leech amount, or a minion's hit DPS and its damage. A row where they differ has to say so itself.
 */
export function twinsOf(ids: string[], rows: Moves[], names: Names) {
  const isTwin = (a: string, b: string) => {
    const moving = rows
      .map(({ diff }) => writtenAlike(a, b, names, diff))
      .filter((both) => both && (both.a || both.b))
    return moving.filter((both) => both!.a === both!.b).length * 2 > moving.length
  }
  const twins: Record<string, string> = {}
  const kept: string[] = []
  for (const id of ids) {
    const twin = kept.find((other) => isTwin(other, id))
    if (twin) twins[id] = twin
    else kept.push(id)
  }
  return twins
}

/** "Effective hit pool +120", for each number a change moves that is worth saying. About a skill, its name goes. */
export const sayMoves = (moves: Moves, first: string[], names: Names, about?: string) =>
  movesOf(moves, first, names).map(
    (id) => `${names.sayName(id, about)} ${writeChange(names.infoOf(id)!, moves.diff?.[id]).text}`
  )

/** What a skill moves, under the ids of the part of a skill it takes the place of. */
export function moveOnto<T extends Moves>(moves: T, from: string, onto: SkillPart): T {
  const rename = (id: string) => {
    const { key, skill, minion } = parseId(id)
    return skill?.skill === from ? `${prefixOf(onto)}${minion ? 'minion:' : ''}${key}` : id
  }
  const diff = moves.diff && Object.entries(moves.diff).map(([id, value]) => [rename(id), value])
  return { ...moves, diff: diff && Object.fromEntries(diff), shown: moves.shown?.map(rename) }
}
