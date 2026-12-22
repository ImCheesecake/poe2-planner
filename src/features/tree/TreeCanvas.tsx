import { useEffect, useMemo, useRef, type KeyboardEvent, type PointerEvent } from 'react'
import { useBuild } from '@/build/build'
import { isTake } from '@/domain/tests'
import { useLit } from '@/stores/lit'
import { point, unpoint, usePointed } from '@/stores/pointed'
import type { Scene } from './draw'
import type { TreeNode } from './model'
import { NodeCard } from './NodeCard'
import { useTreePictures } from './pictures'
import { useTree } from './tree-context'
import { createTreeMap } from './tree-map'
import { useCanTest, useTestNode } from './useTestNode'

const STEP = 70
const MOVES: Record<string, [number, number] | undefined> = {
  ArrowLeft: [-STEP, 0],
  ArrowRight: [STEP, 0],
  ArrowUp: [0, -STEP],
  ArrowDown: [0, STEP],
}
const ZOOMS: Record<string, number | undefined> = { '+': 1.3, '=': 1.3, '-': 1 / 1.3 }

/** What is drawn: the tree, and what the mouse is on there or in the list. */
function useScene(): Scene | null {
  const { state } = useTree()
  const { me, tests } = useBuild()
  const pointedId = usePointed(({ pointed }) => pointed?.node)
  const lit = useLit(({ nodes }) => nodes)
  const { icons, frames, stone, face } = useTreePictures(state?.model, me.ascendancy || me.class)
  return useMemo(() => {
    if (!state) return null
    const { nodes } = state.model
    return {
      ...state,
      hits: lit ? new Set(lit.flatMap((id) => nodes.get(id) ?? [])) : state.hits,
      pointed: pointedId === undefined ? undefined : nodes.get(pointedId),
      named: tests.filter(isTake).flatMap(({ change }) => nodes.get(change.id) ?? []),
      pictures: { icons, frames, stone, face },
    }
  }, [state, tests, pointedId, lit, icons, frames, stone, face])
}

export function TreeCanvas() {
  const canvas = useRef<HTMLCanvasElement>(null)
  const { mapRef } = useTree()
  const scene = useScene()
  const testNode = useTestNode()
  const canTest = useCanTest()
  /** The node a finger was on before this tap: the first tap shows a node, the second one tests it. */
  const shown = useRef<number>(undefined)

  useEffect(() => {
    const tree = createTreeMap(canvas.current!, unpoint)
    mapRef.current = tree
    return () => {
      tree.remove()
      mapRef.current = null
    }
  }, [mapRef])
  useEffect(() => mapRef.current?.show(scene), [mapRef, scene])

  const nodeUnder = ({ clientX, clientY }: { clientX: number; clientY: number }) =>
    mapRef.current?.nodeAt(clientX, clientY)
  const show = (node: TreeNode | undefined) => {
    if (!node || !mapRef.current) return unpoint()
    const card = <NodeCard key={node.id} id={node.id} />
    point({ anchor: mapRef.current.anchorOf(node), side: 'right', node: node.id, card })
  }
  const follow = (event: PointerEvent) => {
    if (event.pointerType !== 'mouse' || event.buttons) return
    const node = nodeUnder(event)
    if (node?.id !== usePointed.getState().pointed?.node) show(node)
    canvas.current!.style.cursor = node ? (canTest(node) ? 'pointer' : 'default') : ''
  }
  const click = (event: PointerEvent | React.MouseEvent) => {
    const node = nodeUnder(event)
    const isMouse =
      !('pointerType' in event.nativeEvent) || event.nativeEvent.pointerType === 'mouse'
    if (node && (isMouse || shown.current === node.id)) testNode(node)
    else show(node)
  }
  const press = (event: KeyboardEvent) => {
    const move = MOVES[event.key]
    const times = ZOOMS[event.key]
    if (!move && !times) return
    event.preventDefault()
    if (move) mapRef.current?.moveBy(...move)
    if (times) mapRef.current?.zoomBy(times)
  }
  return (
    <canvas
      ref={canvas}
      tabIndex={0}
      aria-label="Your passive tree. Drag or arrow keys move it, scroll, plus and minus zoom."
      className="absolute inset-0 size-full cursor-grab touch-none active:cursor-grabbing"
      onPointerDown={() => {
        shown.current = usePointed.getState().pointed?.node
      }}
      onPointerMove={follow}
      onPointerLeave={(event) => event.pointerType === 'mouse' && unpoint()}
      onClick={click}
      onKeyDown={press}
    />
  )
}
