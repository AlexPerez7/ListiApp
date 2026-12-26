// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { detectAndroidApp, inAndroidApp, installedApkVersion } from '../widgetLink'
import { checkApkUpdate, isNewerVersion, releaseVersion } from '../apkUpdate'

afterEach(() => {
  sessionStorage.clear(); localStorage.clear(); vi.unstubAllGlobals()
  window.history.replaceState(null, '', '/')
})

const release = (tag: string) => vi.fn(async () => new Response(JSON.stringify({ tag_name: tag })))

describe('aviso de APK nuevo', () => {
  it('compara versiones por número, no por texto', () => {
    expect(isNewerVersion('1.0.10', '1.0.9')).toBe(true)
    expect(isNewerVersion('1.0.1', '1.0.1')).toBe(false)
    expect(isNewerVersion('1.0', '1.0.1')).toBe(false)
  })

  it('solo reconoce las versiones de Android', () => {
    expect(releaseVersion({ tag_name: 'android-v1.2.0' })).toBe('1.2.0')
    expect(releaseVersion({ tag_name: 'v2.0.0' })).toBeNull()
    expect(releaseVersion({})).toBeNull()
  })

  it('toma la versión que informa la app y la quita de la dirección', () => {
    window.history.replaceState(null, '', '/?apk=1.0.2&title=hola#/lista/abc')
    detectAndroidApp()
    expect(installedApkVersion()).toBe('1.0.2')
    expect(inAndroidApp()).toBe(true)
    expect(window.location.search).toBe('?title=hola')
    expect(window.location.hash).toBe('#/lista/abc')
  })

  it('fuera de la app no consulta a GitHub', async () => {
    const request = release('android-v9.0.0')
    vi.stubGlobal('fetch', request)
    detectAndroidApp()
    await checkApkUpdate(true)
    expect(request).not.toHaveBeenCalled()
  })

  it('en la app consulta como máximo cada varias horas, salvo que se pida', async () => {
    window.history.replaceState(null, '', '/?apk=1.0.2')
    detectAndroidApp()
    const request = release('android-v1.0.3')
    vi.stubGlobal('fetch', request)
    await checkApkUpdate()
    await checkApkUpdate()
    expect(request).toHaveBeenCalledTimes(1)
    await checkApkUpdate(true)
    expect(request).toHaveBeenCalledTimes(2)
  })
})
