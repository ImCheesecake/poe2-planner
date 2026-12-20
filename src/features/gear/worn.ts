import type { Me, Numbers } from '@/engine/types'

/** What you wear there, and for a socket on the tree the jewel in it. */
export function wornIn(me: Me, numbers: Numbers | undefined, slot: string) {
  const item = me.items[slot]
  if (item) return { name: item.name, item }
  const jewel = numbers?.sockets.find((socket) => socket.slot === slot)
  return jewel?.item ? { name: jewel.item } : null
}

/** The tested item that leaves no room for what is in this slot. */
export const stoppedBy = (numbers: Numbers | undefined, slot: string) =>
  numbers?.changes.find(({ stops }) => stops?.some((stop) => stop.slot === slot))?.name
