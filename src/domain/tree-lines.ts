import { themeOfLine } from './themes'

interface Holder {
  id: number
  lines: string[]
  /** The weapon set it counts with, 0 for both. */
  set: number
}
/** One stat of your tree, added up over the nodes that have it. */
export interface TreeLine {
  text: string
  set: number
  nodes: number[]
}
export interface TreeGroup {
  theme: string
  lines: TreeLine[]
}

const FIRST_NUMBER = /\d+(\.\d+)?/
/** Two lines are one stat when only their first number differs. */
const shapeOf = (line: string) => line.replace(FIRST_NUMBER, '#')
const written = (value: number) => String(Math.round(value * 100) / 100)

/** What your nodes say, each stat once with its numbers added up, under what it is about. */
export function linesOfTree(nodes: Holder[]): TreeGroup[] {
  const found = new Map<string, TreeLine & { shape: string; sum: number; hasNumber: boolean }>()
  for (const { id, lines, set } of nodes)
    for (const line of lines) {
      const shape = shapeOf(line)
      const key = `${set} ${shape}`
      const amount = Number(FIRST_NUMBER.exec(line)?.[0] ?? 0)
      const old = found.get(key)
      found.set(key, {
        text: line,
        shape,
        set,
        hasNumber: shape !== line,
        sum: (old?.sum ?? 0) + amount,
        nodes: [...(old?.nodes ?? []), id],
      })
    }
  const groups = new Map<string, TreeLine[]>()
  for (const { text, shape, set, sum, hasNumber, nodes: holders } of found.values()) {
    const theme = themeOfLine(text)
    const line = { set, nodes: holders, text: hasNumber ? shape.replace('#', written(sum)) : text }
    groups.set(theme, [...(groups.get(theme) ?? []), line])
  }
  const most = (a: TreeLine, b: TreeLine) => b.nodes.length - a.nodes.length
  const size = ({ lines }: TreeGroup) => new Set(lines.flatMap(({ nodes: ids }) => ids)).size
  return [...groups]
    .map(([theme, lines]) => ({ theme, lines: lines.toSorted(most) }))
    .toSorted((a, b) => size(b) - size(a))
}

const SITUATION =
  /\b(if|while|when|during|after|recently|against|nearby|on low life|on full life|per|for each|enemies affected)\b/i
/** Why a node moves no number: PoB2 can't read it, it waits for something, or the build has no use for it. */
export function whyStill(lines: string[], unread: string[] = []) {
  if (unread.length >= lines.length) return "PoB2 can't count this."
  if (lines.some((line) => !unread.includes(line) && SITUATION.test(line)))
    return 'Changes no number now. It only counts in the situation it names.'
  return 'Changes no number of this build in PoB2.'
}
