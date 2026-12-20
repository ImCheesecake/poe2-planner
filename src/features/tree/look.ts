import type { Standing, TreeNode } from './model'

const COLOURS = {
  taken: [
    '--color-points-normal',
    '--color-points-red',
    '--color-points-green',
    '--color-points-blue',
  ],
  planned: [
    '--color-testing',
    '--color-planned-red',
    '--color-planned-green',
    '--color-planned-blue',
  ],
  'given back': ['--color-given-back'],
  free: ['--color-muted-foreground'],
}
/** The colours are tokens, so the page and the canvas have the same ones. */
export const tokenOf = ({ kind, set }: Standing) => COLOURS[kind][set] ?? COLOURS[kind][0]!

interface Size {
  icon: number
  frame: number
  /** The smallest frame on screen for a node you have. */
  least: number
}
const SIZES: Size[] = [
  { icon: 50, frame: 73, least: 13 },
  { icon: 73, frame: 108, least: 21 },
  { icon: 110, frame: 162, least: 28 },
  { icon: 0, frame: 103, least: 20 },
]
const NONE: Size = { icon: 0, frame: 0, least: 0 }
export const sizeOf = ({ type }: TreeNode) => SIZES[type] ?? NONE

/** How wide a node is on screen. The ones you have stay readable when you zoom out. */
export function widthOf(node: TreeNode, isHeldNode: boolean, scale: number) {
  const { frame, least } = sizeOf(node)
  return isHeldNode
    ? Math.max(frame * scale * 1.1, least * Math.min(1, 0.3 + scale * 12))
    : frame * scale
}

type Frames = [taken: string, planned: string, free: string]
const FRAMES: Frames[] = [
  ['PSSkillFrameActive', 'PSSkillFrameHighlighted', 'PSSkillFrame'],
  ['NotableFrameAllocated', 'NotableFrameCanAllocate', 'NotableFrameUnallocated'],
  ['KeystoneFrameAllocated', 'KeystoneFrameCanAllocate', 'KeystoneFrameUnallocated'],
  ['JewelFrameAllocated', 'JewelFrameCanAllocate', 'JewelFrameUnallocated'],
]
const ASCENDANCY: Frames = [
  'AscendancyFrameNormalAllocated',
  'AscendancyFrameNormalAllocated',
  'AscendancyFrameNormalUnallocated',
]
export function frameOf(node: TreeNode, { kind }: Standing) {
  const [taken, planned, free] = node.isAscendancy ? ASCENDANCY : (FRAMES[node.type] ?? FRAMES[0]!)
  return kind === 'planned' ? planned : kind === 'taken' ? taken : free
}
