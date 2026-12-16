const SCRYFALL_API = 'https://api.scryfall.com'
const REQUEST_INTERVAL = 125
const RATE_LIMIT_COOLDOWN = 5 * 60 * 1000

let nextRequestAt = 0
let blockedUntil = 0

export function isUniversesBeyondPrinting(print: { promo_types?: string[] }) {
  return print.promo_types?.includes('universesbeyond') ?? false
}

async function fetchScryfall<T>(path: string, query: Record<string, string>): Promise<T | undefined> {
  if (Date.now() < blockedUntil) return undefined
  const requestAt = Math.max(Date.now(), nextRequestAt)
  nextRequestAt = requestAt + REQUEST_INTERVAL
  if (requestAt > Date.now()) {
    await new Promise(resolve => setTimeout(resolve, requestAt - Date.now()))
  }
  if (Date.now() < blockedUntil) return undefined

  const url = new URL(path, SCRYFALL_API)
  url.search = new URLSearchParams(query).toString()
  const response = await fetch(url, {
    headers: { 'User-Agent': 'DeckPassport/1.0', 'Accept': 'application/json' },
    signal: AbortSignal.timeout(5000)
  })
  if (response.status === 429) {
    const retryAfter = response.headers.get('Retry-After')
    const retryTime = retryAfter && /^\d+$/.test(retryAfter)
      ? Date.now() + Number(retryAfter) * 1000
      : Date.parse(retryAfter ?? '')
    blockedUntil = Math.max(Date.now() + RATE_LIMIT_COOLDOWN, retryTime || 0)
    console.warn('Scryfall rate limited original-print lookups; pausing requests until', new Date(blockedUntil).toISOString())
    return undefined
  }
  if (response.status === 404) return undefined
  if (!response.ok) throw new Error(`Scryfall returned ${response.status}`)
  return await response.json() as T
}

async function findOriginalPrinting(query: string) {
  const prints = await fetchScryfall<{ data: { promo_types?: string[] }[] }>('/cards/search', {
    q: query,
    unique: 'prints',
    order: 'released',
    dir: 'asc'
  })
  return prints?.data[0]
}

export async function getOriginalPrintingIsUniversesBeyond(name: string): Promise<boolean | undefined> {
  try {
    let originalPrint = /["\\]/.test(name) ? undefined : await findOriginalPrinting(`!"${name}"`)
    if (!originalPrint) {
      const card = await fetchScryfall<{ oracle_id?: string }>('/cards/named', { exact: name })
      if (!card?.oracle_id) return undefined
      originalPrint = await findOriginalPrinting(`oracleid:${card.oracle_id}`)
    }
    return originalPrint && isUniversesBeyondPrinting(originalPrint)
  } catch (error) {
    console.warn(`Could not classify the original printing of ${name}`, error)
    return undefined
  }
}
