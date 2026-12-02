import { describe, expect, it } from 'vitest'
import { themeResponse } from '../../src/main/theme-response'

describe('seekable theme media', () => {
  const bytes = Uint8Array.from([0, 1, 2, 3, 4, 5])
  it('returns an explicit media length, type and anonymous CORS', async () => {
    const response = themeResponse(bytes, 'audio/wav', null)
    expect(response.status).toBe(200)
    expect(response.headers.get('content-length')).toBe('6')
    expect(response.headers.get('content-type')).toBe('audio/wav')
    expect(response.headers.get('access-control-allow-origin')).toBe('*')
    expect(new Uint8Array(await response.arrayBuffer())).toEqual(bytes)
  })
  it.each([['bytes=1-3', 1, 3], ['bytes=4-', 4, 5], ['bytes=-2', 4, 5], ['bytes=4-99', 4, 5]] as const)('serves %s without losing range metadata', async (range, start, end) => {
    const response = themeResponse(bytes, 'video/mp4', range)
    expect(response.status).toBe(206)
    expect(response.headers.get('content-range')).toBe(`bytes ${start}-${end}/6`)
    expect(response.headers.get('content-length')).toBe(String(end - start + 1))
    expect(new Uint8Array(await response.arrayBuffer())).toEqual(bytes.subarray(start, end + 1))
  })
  it.each(['bytes=9-', 'bytes=3-1', 'bytes=-0', 'bytes=-', 'bytes=0-1,4-5'])('rejects invalid range %s', range => {
    expect(themeResponse(bytes, 'audio/wav', range).status).toBe(416)
  })
  it('answers HEAD with metadata and no payload', async () => {
    const response = themeResponse(bytes, 'audio/wav', null, 'HEAD')
    expect(response.headers.get('content-length')).toBe('6')
    expect((await response.arrayBuffer()).byteLength).toBe(0)
  })
})
