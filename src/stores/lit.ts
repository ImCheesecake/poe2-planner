import { create } from 'zustand'

/** The nodes a line of the list is about, lit on the tree while you point at it. */
export const useLit = create<{ nodes: number[] | null }>(() => ({ nodes: null }))
const light = (nodes: number[] | null) => useLit.setState({ nodes })

export const lighting = (nodes: number[]) => ({
  onPointerEnter: () => light(nodes),
  onFocus: () => light(nodes),
  onPointerLeave: () => light(null),
  onBlur: () => light(null),
})
