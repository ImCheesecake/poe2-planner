import { CAUTION, POINTS } from '@/domain/game'
import { search } from '@/domain/words'
import type { TreeOption } from '@/engine/types'
import { usePage } from '@/stores/page'
import { useListView, useOrder, useReach } from '../list/columns'
import { OptionGroup } from '../list/OptionGroup'
import { ListColumns, OptionHeads } from '../list/OptionHeads'
import { ListNote, Measuring, OptionHeader, OptionList } from '../list/OptionList'
import { NodeRow } from './NodeRow'
import { SocketsNear, TestedNodes } from './TestedNodes'
import { REACH, useNearNodes } from './useNearNodes'

const named = ({ name, choice }: TreeOption) => (choice ? `${name}: ${choice}` : name)

/** What the options of one node have in common is written with the first of them. */
function textsOf(nodes: TreeOption[], isAscendancy: boolean) {
  const told = new Map<number, string[]>()
  return new Map(
    nodes.map((node): [TreeOption, string] => {
      if (!isAscendancy) return [node, CAUTION[node.name] ?? '']
      const before = told.get(node.id) ?? []
      const lines = (node.text ?? []).filter(
        (line) => !line.endsWith(':') && !before.includes(line)
      )
      told.set(node.id, [...before, ...lines])
      return [node, lines.join('. ')]
    })
  )
}

/** The list beside the tree: the nodes you can take with one kind of point. */
export function NodeOptions() {
  const spend = usePage((page) => page.spend)
  const find = search(usePage((page) => page.find))
  const { nodes = [], isDone, percent, error } = useNearNodes(spend)
  const view = useListView(nodes, { hasPoints: true })
  const order = useOrder(view)
  const reach = useReach(view)
  const isAscendancy = spend === 'ascendancy'
  const sorted = nodes.toSorted(order)
  const texts = textsOf(nodes, isAscendancy)
  const rowsOf = (list: TreeOption[]) =>
    list.map((node) => (
      <NodeRow
        key={`${node.id} ${node.option ?? ''}`}
        node={node}
        name={named(node)}
        text={texts.get(node) ?? ''}
        isDimmed={!!find && !find(named(node))}
      />
    ))
  const rest = sorted.filter((option) => reach(option) === 'none')
  return (
    <OptionList isBesideTree isOld={!isDone}>
      <OptionHeader
        title={isAscendancy ? 'Ascendancy nodes' : `Nodes within ${REACH} ${POINTS[spend].one}s`}
        note="Click one here or on the tree to test it"
      />
      <ListColumns view={view}>
        <OptionHeads rows={nodes} />
        {nodes.length > 0 && (
          <>
            <TestedNodes />
            <OptionGroup>
              {rowsOf(sorted.filter((option) => reach(option) === 'column'))}
            </OptionGroup>
            <OptionGroup title="Change other numbers">
              {rowsOf(sorted.filter((option) => reach(option) === 'other'))}
            </OptionGroup>
            {isAscendancy && <OptionGroup title="No number in PoB2">{rowsOf(rest)}</OptionGroup>}
            {spend === 'normal' && <SocketsNear />}
          </>
        )}
      </ListColumns>
      <Measuring>
        {error ?? (!nodes.length && !isDone && `Measuring the nodes around you: ${percent}%.`)}
      </Measuring>
      {!isAscendancy && rest.length > 0 && (
        <ListNote>{rest.length} more change no number PoB2 shows.</ListNote>
      )}
    </OptionList>
  )
}
