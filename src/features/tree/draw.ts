import type { ZoomTransform } from 'd3-zoom'
import { colourOf } from '@/domain/game'
import { treeFrame } from '@/domain/pictures'
import { frameOf, sizeOf, tokenOf, widthOf } from './look'
import {
  isHeld,
  setOfColour,
  standingOf,
  standingOfLink,
  type Standing,
  type Standings,
  type TreeLink,
  type TreeModel,
  type TreeNode,
} from './model'
import { paysWith, pointsTo, wayTo, type Reach } from './reach'

export interface TreePictures {
  icons?: HTMLCanvasElement
  frames?: HTMLImageElement
  stone?: HTMLImageElement
  face?: HTMLImageElement
}
export interface Scene {
  model: TreeModel
  standings: Standings
  reach: Reach
  /** What the search found. */
  hits: Set<TreeNode> | null
  /** What the mouse is on, on the tree or in the list. */
  pointed?: TreeNode
  /** The nodes you test, which get their name on the map. */
  named: TreeNode[]
  pictures: TreePictures
}
export interface View {
  width: number
  height: number
  density: number
  transform: ZoomTransform
}

const FONT = '17px Alegreya, serif'
export const loadTreeFont = () => document.fonts.load(FONT)
const FULL = 2 * Math.PI
const STONE = 128

export function drawTree(canvas: HTMLCanvasElement, scene: Scene | null, view: View) {
  const context = canvas.getContext('2d')!
  const { width, height, density, transform } = view
  const { k: scale } = transform
  const styles = getComputedStyle(canvas)
  const colour = (token: string) => styles.getPropertyValue(token)
  const isSeen = (x: number, y: number, margin: number) =>
    x > -margin && x < width + margin && y > -margin && y < height + margin

  context.setTransform(density, 0, 0, density, 0, 0)
  context.fillStyle = colour('--color-tree')
  context.fillRect(0, 0, width, height)
  if (!scene) return
  const { model, standings, reach, hits, pointed, pictures } = scene
  const aim = pointed && !isHeld(standingOf(standings, pointed)) ? pointed : undefined
  const way = aim && pointsTo(reach, aim) ? wayTo(reach, aim) : []
  const onTheWay = new Set(way.map(({ node }) => node))
  const wayColour =
    aim && colour(tokenOf({ kind: 'planned', set: setOfColour(colourOf(paysWith(reach, aim))) }))

  drawGround()
  drawLinks()
  if (wayColour) drawWay(wayColour)
  for (const isHeldPass of [false, true])
    for (const node of model.nodes.values())
      if (node.isReal && isHeld(standingOf(standings, node)) === isHeldPass) drawNode(node)
  if (pointed) ring(pointed, 2, '#ffffff', 2)
  drawNames()

  function drawGround() {
    const { stone, face } = pictures
    if (stone) {
      const x = -(((-transform.x % STONE) + STONE) % STONE)
      const y = -(((-transform.y % STONE) + STONE) % STONE)
      context.save()
      context.translate(x, y)
      context.fillStyle = context.createPattern(stone, 'repeat')!
      context.fillRect(0, 0, width + 2 * STONE, height + 2 * STONE)
      context.restore()
    }
    context.imageSmoothingQuality = 'high'
    if (!face) return
    const size = 1500 * scale
    context.globalAlpha = 0.8
    for (const [x, y] of [[0, 0] as const, ...(model.art ? [model.art] : [])])
      context.drawImage(
        face,
        transform.applyX(x) - size / 2,
        transform.applyY(y) - size / 2,
        size,
        size
      )
    context.globalAlpha = 1
  }

  function trace({ from, to, arc }: TreeLink) {
    if (!arc) {
      context.moveTo(transform.applyX(from.x), transform.applyY(from.y))
      context.lineTo(transform.applyX(to.x), transform.applyY(to.y))
      return
    }
    const x = transform.applyX(arc.x)
    const y = transform.applyY(arc.y)
    const radius = arc.radius * scale
    context.moveTo(x + radius * Math.cos(arc.start), y + radius * Math.sin(arc.start))
    context.arc(x, y, radius, arc.start, arc.end, arc.isBackwards)
  }

  function stroke(links: TreeLink[], style: string, lineWidth: number) {
    context.beginPath()
    links.forEach(trace)
    context.strokeStyle = style
    context.lineWidth = lineWidth
    context.stroke()
  }

  function drawLinks() {
    const byToken = new Map<string, TreeLink[]>()
    const plain: TreeLink[] = []
    const isOnScreen = (node: TreeNode) =>
      isSeen(transform.applyX(node.x), transform.applyY(node.y), 2500 * scale)
    for (const link of model.links) {
      if (!link.isDrawn || !(isOnScreen(link.from) || isOnScreen(link.to))) continue
      const standing = standingOfLink(standings, link)
      if (standing.kind === 'free') plain.push(link)
      else byToken.set(tokenOf(standing), [...(byToken.get(tokenOf(standing)) ?? []), link])
    }
    stroke(plain, colour('--color-tree-line'), Math.max(0.6, Math.min(3, 9 * scale)))
    for (const [token, links] of byToken) {
      context.globalAlpha = 0.25
      stroke(links, colour(token), Math.max(6, 34 * scale))
      context.globalAlpha = 1
      stroke(links, colour(token), Math.max(2, Math.min(6, 15 * scale)))
    }
  }

  function drawWay(style: string) {
    context.setLineDash([6, 4])
    stroke(
      way.map(({ link }) => link),
      style,
      Math.max(2, Math.min(6, 15 * scale))
    )
    context.setLineDash([])
  }

  function placeOf(node: TreeNode) {
    const standing = standingOf(standings, node)
    return {
      x: transform.applyX(node.x),
      y: transform.applyY(node.y),
      size: widthOf(node, isHeld(standing), scale),
      standing,
    }
  }
  function circle(x: number, y: number, radius: number) {
    context.beginPath()
    context.arc(x, y, radius, 0, FULL)
  }
  function ring(node: TreeNode, distance: number, style: string, lineWidth: number) {
    const { x, y, size } = placeOf(node)
    circle(x, y, size / 2 + distance)
    context.strokeStyle = style
    context.lineWidth = lineWidth
    context.stroke()
  }

  function drawNode(node: TreeNode) {
    const { x, y, size, standing } = placeOf(node)
    if (!isSeen(x, y, size)) return
    const isHit = !!hits?.has(node)
    const isAim = node === pointed || onTheWay.has(node)
    if (isHit) {
      circle(x, y, Math.max(size / 2 + 3, 5))
      context.fillStyle = 'rgba(255, 255, 255, 0.9)'
      context.fill()
    }
    if (size < 5) {
      context.fillStyle =
        (onTheWay.has(node) && wayColour) ||
        colour(isHit ? '--color-tree' : node.type ? '--color-muted-foreground' : '--color-input')
      const side = Math.max(1, size / 1.5)
      context.fillRect(x - size / 3, y - size / 3, side, side)
      return
    }
    context.globalAlpha = opacityOf(standing, isHit, isAim)
    drawPictures(node, standing, x, y, size)
    context.globalAlpha = 1
    const isChanged = standing.kind === 'planned' || standing.kind === 'given back' || standing.set
    if (isChanged) ring(node, 1, colour(tokenOf(standing)), Math.min(2, size / 8))
  }
  function opacityOf(standing: Standing, isHit: boolean, isAim: boolean) {
    if (isHit || isAim) return 1
    if (hits) return isHeld(standing) ? 0.35 : 0.2
    return isHeld(standing) ? 1 : 0.5
  }
  function drawPictures(node: TreeNode, standing: Standing, x: number, y: number, size: number) {
    const { icon, frame } = sizeOf(node)
    const onSheet = model.icons[node.icon]
    if (pictures.icons && icon && onSheet) {
      const side = (size * icon) / frame
      context.drawImage(pictures.icons, ...onSheet, x - side / 2, y - side / 2, side, side)
    }
    const frameName = frameOf(model.frames, node, standing)
    const place = frameName && treeFrame(frameName)
    if (pictures.frames && place) {
      const tall = (size * place[3]) / place[2]
      context.drawImage(pictures.frames, ...place, x - size / 2, y - size / 2, size, tall)
    }
  }

  /** A name that would cover another one is left out. */
  function drawNames() {
    context.font = FONT
    context.textBaseline = 'middle'
    context.lineJoin = 'round'
    const placed: { left: number; right: number; y: number }[] = []
    for (const node of new Set([pointed, ...(scene?.named ?? [])])) {
      if (!node) continue
      const { x, y, size } = placeOf(node)
      const { width: wide } = context.measureText(node.name)
      const gap = size / 2 + 8
      const left = x + gap + wide > width - 8 ? x - gap - wide : x + gap
      const right = left + wide
      const isCovering = placed.some(
        (other) => left < other.right && other.left < right && Math.abs(other.y - y) < 22
      )
      if (!isSeen(x, y, 0) || isCovering) continue
      placed.push({ left, right, y })
      context.strokeStyle = colour('--color-tree')
      context.lineWidth = 5
      context.strokeText(node.name, left, y)
      context.fillStyle = node === pointed ? '#ffffff' : colour('--color-testing')
      context.fillText(node.name, left, y)
    }
  }
}
