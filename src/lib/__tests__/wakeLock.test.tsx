// @vitest-environment happy-dom
import { act, useEffect } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

class Sentinel extends EventTarget {
  released = false
  release = vi.fn(async () => { this.released = true; this.dispatchEvent(new Event('release')) })
}
const sentinels: Sentinel[] = []
const request = vi.fn(async () => { const sentinel = new Sentinel(); sentinels.push(sentinel); return sentinel })
Object.defineProperty(navigator, 'wakeLock', { value: { request }, configurable: true })
const { useWakeLock } = await import('../../hooks/useWakeLock')
Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })

let root: Root | undefined
let visibility: DocumentVisibilityState = 'visible'
let latest = false
function Probe({ enabled }: { enabled: boolean }) {
  const held = useWakeLock(enabled)
  useEffect(() => { latest = held })
  return null
}
async function render(enabled: boolean) {
  root ??= createRoot(document.body.appendChild(document.createElement('div')))
  await act(async () => root!.render(<Probe enabled={enabled} />))
}
beforeEach(() => {
  sentinels.length = 0; request.mockClear(); latest = false; visibility = 'visible'
  vi.spyOn(document, 'visibilityState', 'get').mockImplementation(() => visibility)
})
afterEach(async () => {
  if (root) await act(async () => root?.unmount())
  root = undefined; document.body.innerHTML = ''; vi.restoreAllMocks()
})

describe('pantalla encendida durante la compra', () => {
  it('pide el bloqueo al activarlo y lo suelta al desactivarlo o salir', async () => {
    await render(false)
    expect(request).not.toHaveBeenCalled()
    await render(true)
    expect(request).toHaveBeenCalledWith('screen'); expect(latest).toBe(true)
    await render(false)
    expect(sentinels[0].release).toHaveBeenCalledTimes(1); expect(latest).toBe(false)
    await render(true)
    await act(async () => root?.unmount()); root = undefined
    expect(sentinels[1].release).toHaveBeenCalledTimes(1)
  })
  it('vuelve a pedirlo al regresar a la app tras ocultarla', async () => {
    await render(true)
    visibility = 'hidden'
    await act(async () => { await sentinels[0].release() })
    expect(latest).toBe(false)
    await act(async () => { document.dispatchEvent(new Event('visibilitychange')) })
    expect(request).toHaveBeenCalledTimes(1)
    visibility = 'visible'
    await act(async () => { document.dispatchEvent(new Event('visibilitychange')) })
    expect(request).toHaveBeenCalledTimes(2); expect(latest).toBe(true)
  })
  it('no falla ni se queda activo si el navegador rechaza el bloqueo', async () => {
    request.mockRejectedValueOnce(new Error('NotAllowedError'))
    await render(true)
    expect(latest).toBe(false)
    await act(async () => { document.dispatchEvent(new Event('visibilitychange')) })
    expect(request).toHaveBeenCalledTimes(2); expect(latest).toBe(true)
  })
  it('suelta un bloqueo concedido después de desactivar', async () => {
    let grant!: (sentinel: Sentinel) => void
    request.mockImplementationOnce(() => new Promise<Sentinel>((resolve) => { grant = resolve }) as never)
    await render(true); await render(false)
    const late = new Sentinel(); await act(async () => grant(late))
    expect(late.release).toHaveBeenCalledTimes(1); expect(latest).toBe(false)
  })
})
