export default defineEventHandler(async (event) => {
  const { url } = getQuery(event)

  if (!url || typeof url !== 'string') {
    throw createError({ statusCode: 400, message: 'Missing url parameter' })
  }

  const parsed = new URL(url)
  if (parsed.hostname !== 'cards.scryfall.io') {
    throw createError({ statusCode: 403, message: 'Only Scryfall image URLs are allowed' })
  }

  const response = await fetch(url, {
    headers: {
      'User-Agent': 'DeckPassport/1.0 (https://deck-passport.yohannbethoule.com)'
    }
  })
  if (!response.ok) {
    let body: string | undefined
    try {
      body = await response.text()
    } catch {
      body = undefined
    }

    console.error('[image-proxy] Failed to fetch image', {
      url,
      status: response.status,
      statusText: response.statusText,
      contentType: response.headers.get('content-type'),
      body: body?.slice(0, 500)
    })

    throw createError({ statusCode: response.status, message: 'Failed to fetch image' })
  }

  const contentType = response.headers.get('content-type') ?? 'image/jpeg'
  setResponseHeader(event, 'content-type', contentType)
  setResponseHeader(event, 'cache-control', 'public, max-age=86400')

  const buffer = Buffer.from(await response.arrayBuffer())
  return send(event, buffer, contentType)
})
