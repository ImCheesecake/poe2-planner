import { skipToken, useQuery } from '@tanstack/react-query'
import { useMemo } from 'react'
import { classPicture } from '@/domain/pictures'
import frameSheet from '@/pictures/tree-frames.webp'
import iconSheet from '@/pictures/tree-icons.webp'
import stoneTile from '@/pictures/stone.webp'
import type { TreePictures } from './draw'
import type { TreeModel } from './model'

const FULL = 2 * Math.PI

async function loadPicture(src: string) {
  const picture = new Image()
  picture.src = src
  await picture.decode()
  return picture
}
/** Nothing to load while the character isn't open yet. */
const usePicture = (src: string) =>
  useQuery({ queryKey: ['picture', src], queryFn: src ? () => loadPicture(src) : skipToken }).data
export const useIconSheet = () => usePicture(iconSheet)

/**
 * Icons are square on the sheet; the game shows them round. willReadFrequently keeps the round sheet in normal memory:
 * without it every frame took 7 to 9 seconds in Edge after some 100 frames of dragging.
 */
function roundIcons(sheet: HTMLImageElement, icons: TreeModel['icons']) {
  const canvas = document.createElement('canvas')
  canvas.width = sheet.naturalWidth
  canvas.height = sheet.naturalHeight
  const context = canvas.getContext('2d', { willReadFrequently: true })!
  context.beginPath()
  for (const [x, y, width, height] of icons.filter((icon) => icon !== undefined)) {
    context.moveTo(x + width - 1, y + height / 2)
    context.arc(x + width / 2, y + height / 2, width / 2 - 1, 0, FULL)
  }
  context.clip()
  context.drawImage(sheet, 0, 0)
  return canvas
}

export function useTreePictures(model: TreeModel | undefined, face: string): TreePictures {
  const sheet = useIconSheet()
  const icons = useMemo(() => sheet && model && roundIcons(sheet, model.icons), [sheet, model])
  return {
    icons,
    frames: usePicture(frameSheet),
    stone: usePicture(stoneTile),
    face: usePicture(face && classPicture(face)),
  }
}
