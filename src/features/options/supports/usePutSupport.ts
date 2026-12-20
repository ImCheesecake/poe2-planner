import { useBuild, useChangeTests } from '@/build/build'
import { putSupport, type Socket } from '@/domain/sockets'
import { swap, without, type Test } from '@/domain/tests'
import type { Support } from '@/engine/types'
import { changePage } from '@/stores/page'

/** Changes what is in a socket. The socket stays open, so the list stays where it is. */
export function usePutSupport(skill: string, open?: Socket) {
  const { tests } = useBuild()
  const changeTests = useChangeTests()
  const change = (next: Test[]) => {
    changeTests(next)
    changePage({ selection: { kind: 'supports', skill, socket: open?.key } })
  }
  return {
    change,
    put: (socket: Socket, gem: Support) =>
      change(swap(tests, socket.test, putSupport(skill, socket, gem))),
    takeOut: () => change(without(tests, open?.test)),
  }
}
