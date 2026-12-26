import { describe, expect, it } from 'vitest'
import { buildCsp } from '../csp'

describe('política de seguridad de contenido', () => {
  it('limita las conexiones al proyecto de Supabase y permite el script del tema por hash', () => {
    const policy = buildCsp('https://abc.supabase.co/', ['HASH'])
    expect(policy).toContain("script-src 'self' 'sha256-HASH';")
    expect(policy).toContain("connect-src 'self' data: blob: https://abc.supabase.co wss://abc.supabase.co")
    expect(policy).not.toContain("'unsafe-eval'")
    expect(policy.match(/script-src[^;]*/)![0]).not.toContain('unsafe-inline')
  })
  it('sin URL configurada no abre orígenes externos', () => {
    expect(buildCsp(undefined, []).match(/https?:[^ ;]+/g)).toEqual(['https://api.github.com'])
  })
})
