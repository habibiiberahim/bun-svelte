export const config = {
  runtime: 'edge',
}

const UPSTREAM_BASE = 'https://api-rekrutmen.bkn.go.id/portal/api'

const UPSTREAM_HEADERS: Record<string, string> = {
  Origin: 'https://sscasn.bkn.go.id',
  Referer: 'https://sscasn.bkn.go.id/',
  Accept: 'application/json, text/plain, */*',
  'User-Agent':
    'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36',
}

function jsonError(status: number, message: string): Response {
  return new Response(JSON.stringify({ error: true, message }), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8' },
  })
}

function resolveUpstreamPath(url: URL): string | null {
  const rawPath =
    url.searchParams.get('path') ?? url.pathname.replace(/^\/api\/sscasn\/?/, '')
  const normalized = rawPath.replace(/^\/+/, '').replace(/\/+$/, '')

  if (!normalized || normalized.includes('..') || normalized.includes('://')) {
    return null
  }

  // Only allow the SSCASN endpoints used by the app
  if (normalized === 'event' || /^spf\/[A-Za-z0-9-]+$/.test(normalized)) {
    return normalized
  }

  return null
}

export default async function handler(request: Request): Promise<Response> {
  if (request.method !== 'GET') {
    return jsonError(405, 'Method not allowed')
  }

  const url = new URL(request.url)
  const upstreamPath = resolveUpstreamPath(url)
  if (!upstreamPath) {
    return jsonError(400, 'Invalid SSCASN API path')
  }

  const upstreamUrl = new URL(`${UPSTREAM_BASE}/${upstreamPath}`)
  for (const [key, value] of url.searchParams.entries()) {
    if (key !== 'path') {
      upstreamUrl.searchParams.append(key, value)
    }
  }

  try {
    const upstream = await fetch(upstreamUrl.toString(), {
      method: 'GET',
      headers: UPSTREAM_HEADERS,
    })

    const headers = new Headers()
    headers.set(
      'content-type',
      upstream.headers.get('content-type') || 'application/json; charset=utf-8',
    )
    // Cache successful responses briefly at the edge to reduce upstream load
    if (upstream.ok) {
      headers.set('cache-control', 'public, s-maxage=300, stale-while-revalidate=600')
    } else {
      headers.set('cache-control', 'no-store')
    }

    return new Response(upstream.body, {
      status: upstream.status,
      headers,
    })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Upstream request failed'
    return jsonError(502, `Gagal menghubungi server SSCASN: ${message}`)
  }
}
