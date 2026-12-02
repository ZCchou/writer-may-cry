/** Seekable local media with explicit lengths, including range requests from Chromium. */
export function themeResponse(data: Uint8Array, contentType: string, range: string | null, method = 'GET'): Response {
  const headers = new Headers({
    'Content-Type': contentType, 'Accept-Ranges': 'bytes', 'Access-Control-Allow-Origin': '*',
    'Access-Control-Expose-Headers': 'Content-Length, Content-Range, Accept-Ranges'
  })
  let start = 0; let end = data.length - 1
  if (range) {
    const match = /^bytes=(\d*)-(\d*)$/.exec(range)
    if (!match || (!match[1] && !match[2])) {
      headers.set('Content-Range', `bytes */${data.length}`)
      return new Response(null, { status: 416, headers })
    }
    if (!match[1]) start = Math.max(0, data.length - Number(match[2]))
    else { start = Number(match[1]); if (match[2]) end = Math.min(end, Number(match[2])) }
    if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) || start < 0 || start > end || start >= data.length || (!match[1] && Number(match[2]) === 0)) {
      headers.set('Content-Range', `bytes */${data.length}`)
      return new Response(null, { status: 416, headers })
    }
    headers.set('Content-Range', `bytes ${start}-${end}/${data.length}`)
  }
  const body = data.subarray(start, end + 1)
  headers.set('Content-Length', String(body.byteLength))
  return new Response(method === 'HEAD' ? null : Uint8Array.from(body), { status: range ? 206 : 200, headers })
}
