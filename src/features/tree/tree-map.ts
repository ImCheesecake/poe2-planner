import { select } from 'd3-selection'
import { zoom, zoomIdentity, zoomTransform, type ZoomTransform } from 'd3-zoom'
import { drawTree, loadTreeFont, type Scene } from './draw'
import { widthOf } from './look'
import { isHeld, standingOf, type TreeNode } from './model'
import { nodeAt, transformToFit, type Fit } from './places'

const CLOSEST = 0.8
const FARTHEST = 0.012
/** Close enough to read a node. */
const READABLE = 0.12
const EDGE = { x: 23000, y: 18000 }
const FASTEST_WHEEL = 120
const WHEEL_SPEED = 0.0022 / Math.LN2

const clamp = (value: number, most: number) => Math.max(-most, Math.min(most, value))
/** The middle of the screen stays on the tree. */
function keepOnTree(
  transform: ZoomTransform,
  [, [width, height]]: [[number, number], [number, number]]
) {
  const [x, y] = transform.invert([width / 2, height / 2])
  return transform.translate(x - clamp(x, EDGE.x), y - clamp(y, EDGE.y))
}

/** The tree on a canvas: drag to move it, scroll or pinch to zoom. */
export function createTreeMap(canvas: HTMLCanvasElement, onMove: () => void) {
  let scene: Scene | null = null
  let size = { width: 0, height: 0 }
  let frame = 0
  /** What stays in view when the size changes, until you move the tree yourself. */
  let wanted: Fit | null = 'mine'

  const now = () => zoomTransform(canvas)
  const redraw = () => {
    frame ||= requestAnimationFrame(() => {
      frame = 0
      if (size.width)
        drawTree(canvas, scene, { ...size, density: devicePixelRatio, transform: now() })
    })
  }

  const selection = select(canvas)
  const behaviour = zoom<HTMLCanvasElement, unknown>()
    .scaleExtent([FARTHEST, CLOSEST])
    .clickDistance(4)
    .constrain(keepOnTree)
    .wheelDelta((event) => -clamp(event.deltaY, FASTEST_WHEEL) * WHEEL_SPEED)
  selection.call(behaviour).on('dblclick.zoom', null)
  behaviour.transform(selection, zoomIdentity.scale(READABLE))
  behaviour.on('zoom', (event: { sourceEvent: Event | null }) => {
    if (event.sourceEvent) wanted = null
    onMove()
    redraw()
  })

  const fit = (next: Fit) => {
    wanted = next
    if (scene && size.width) behaviour.transform(selection, transformToFit(scene, next, size))
  }
  const resize = () => {
    const before = size
    size = { width: canvas.clientWidth, height: canvas.clientHeight }
    if (!size.width) return
    canvas.width = Math.round(size.width * devicePixelRatio)
    canvas.height = Math.round(size.height * devicePixelRatio)
    if (wanted) fit(wanted)
    else {
      const { k } = now()
      const [dx, dy] = [size.width - before.width, size.height - before.height]
      behaviour.translateBy(selection, dx / 2 / k, dy / 2 / k)
    }
    redraw()
  }
  const observer = new ResizeObserver(resize)
  observer.observe(canvas)
  void loadTreeFont().then(redraw)

  return {
    show(next: Scene | null) {
      const isOther = next && next.model !== scene?.model
      scene = next
      if (isOther) fit('mine')
      redraw()
    },
    fit,
    zoomBy(times: number) {
      wanted = null
      behaviour.scaleBy(selection, times)
    },
    moveBy(dx: number, dy: number) {
      wanted = null
      const { k } = now()
      behaviour.translateBy(selection, -dx / k, -dy / k)
    },
    goTo({ x, y }: TreeNode) {
      wanted = null
      behaviour.transform(
        selection,
        zoomIdentity
          .translate(size.width / 2, size.height / 2)
          .scale(Math.max(now().k, READABLE))
          .translate(-x, -y)
      )
    },
    nodeAt(clientX: number, clientY: number) {
      const { left, top } = canvas.getBoundingClientRect()
      return scene ? nodeAt(scene, now(), clientX - left, clientY - top) : undefined
    },
    /** Where a node is on the screen, also after the tree moved. */
    anchorOf: (node: TreeNode) => ({
      getBoundingClientRect() {
        const { left, top } = canvas.getBoundingClientRect()
        const isOwn = !!scene && isHeld(standingOf(scene.standings, node))
        const width = widthOf(node, isOwn, now().k)
        const x = left + now().applyX(node.x) - width / 2
        const y = top + now().applyY(node.y) - width / 2
        return new DOMRect(x, y, width, width)
      },
    }),
    remove() {
      observer.disconnect()
      cancelAnimationFrame(frame)
      selection.on('.zoom', null)
    },
  }
}
export type TreeMap = ReturnType<typeof createTreeMap>
