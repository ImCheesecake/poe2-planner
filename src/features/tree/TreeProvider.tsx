import { useQuery } from '@tanstack/react-query'
import { useMemo, useRef, type ReactNode } from 'react'
import { useBuild } from '@/build/build'
import { pobQuery } from '@/engine/queries'
import type { Numbers } from '@/engine/types'
import { usePage } from '@/stores/page'
import { nodesWith } from './find-nodes'
import { standingsOf, treeModel, type TreeChanges } from './model'
import { reachOf } from './reach'
import { TreeContext } from './tree-context'
import type { TreeMap } from './tree-map'

const NO_CHANGES: TreeChanges = { added: [], removed: [], colours: {} }
const changesIn = (numbers?: Numbers): TreeChanges => numbers ?? NO_CHANGES

/** The passive tree of the open character, with the nodes you test. */
export function TreeProvider({ children }: { children: ReactNode }) {
  const { character, numbers } = useBuild()
  const spend = usePage((page) => page.spend)
  const find = usePage((page) => page.find)
  const theme = usePage((page) => page.theme)
  const mapRef = useRef<TreeMap>(null)
  const { data } = useQuery({ ...pobQuery(character, { op: 'tree' }), enabled: !!numbers })

  const model = useMemo(() => data && treeModel(data), [data])
  const standings = useMemo(() => model && standingsOf(model, changesIn(numbers)), [model, numbers])
  const reach = useMemo(
    () => model && standings && reachOf(model, standings, spend),
    [model, standings, spend]
  )
  const hits = useMemo(
    () => (model ? nodesWith(model, { find, theme }) : null),
    [model, find, theme]
  )
  const value = useMemo(
    () => ({
      mapRef,
      state: model && standings && reach ? { model, standings, reach, hits } : null,
    }),
    [model, standings, reach, hits]
  )
  return <TreeContext value={value}>{children}</TreeContext>
}
