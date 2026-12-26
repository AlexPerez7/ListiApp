import { act } from 'react'
import { createRoot } from 'react-dom/client'

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })

/** Monta un hook y deja su último valor en `current`. */
export async function renderHook<T>(useHook: () => T) {
  const result = {} as { current: T; unmount: () => Promise<void> }
  function Probe() {
    const value = useHook()
    // oxlint-disable-next-line react-hooks/exhaustive-deps
    result.current = value
    return null
  }
  const root = createRoot(document.createElement('div'))
  await act(async () => root.render(<Probe />))
  result.unmount = () => act(async () => root.unmount())
  return result
}

/** Aplica cambios y espera a que la cola los envíe. */
export const run = (change: () => unknown) => act(async () => { await change() })
