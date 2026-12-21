import gemSheet from '@/data/gem-pictures.json'
import itemPictures from '@/data/item-pictures.json'
import treePictures from '@/data/tree-pictures.json'

export type Rect = [x: number, y: number, width: number, height: number]
const part = (at: number, size: number, sheet = size) =>
  sheet === size ? 0 : (at / (sheet - size)) * 100
const times = (size: number, sheet = size) => (sheet / size) * 100
/** A part of a sheet, as a background that fits whatever size the element has. */
export const spriteOf = ([x, y, width, height]: Rect, [sheetWidth, sheetHeight]: number[]) => ({
  backgroundPosition: `${part(x, width, sheetWidth)}% ${part(y, height, sheetHeight)}%`,
  backgroundSize: `${times(width, sheetWidth)}% ${times(height, sheetHeight)}%`,
})

const GEMS = gemSheet.gems as unknown as Record<string, [number, number] | undefined>
export function gemSprite(name: string) {
  const place = GEMS[name]
  const { cell, size } = gemSheet
  return place ? spriteOf([place[0] * cell, place[1] * cell, cell, cell], size) : null
}

const ITEMS = itemPictures as unknown as Record<string, [string, number, number] | undefined>
export interface ItemPicture {
  src: string
  width: number
  height: number
}
/** The unique with that name, or else the base. */
export function itemPicture(name: string, base = ''): ItemPicture | null {
  const found = ITEMS[name] ?? ITEMS[base]
  if (!found) return null
  const [file, width, height] = found
  return { src: `${import.meta.env.BASE_URL}img/items/${file}.webp`, width, height }
}

/** Where PoB2's pictures of the tree are on the sheets tools/tree_pictures.py makes. */
const TREE = treePictures as unknown as Record<'icons' | 'frames', Record<string, Rect | undefined>>
export const treeIcon = (name: string) => TREE.icons[name]
export const treeFrame = (name: string) => TREE.frames[name]

export const classPicture = (name: string) =>
  `${import.meta.env.BASE_URL}img/class/${encodeURIComponent(name)}.webp`
