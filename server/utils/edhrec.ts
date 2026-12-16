import { z } from 'zod/v4'

const TOP_COMMANDERS_URL = 'https://json.edhrec.com/pages/commanders/year.json'
const CACHE_DURATION = 24 * 60 * 60 * 1000 // 24h
const RETRY_DELAY = 5 * 60 * 1000 // 5mn

const topCommandersSchema = z.object({
  container: z.object({
    json_dict: z.object({
      cardlists: z.array(z.object({
        tag: z.string(),
        cardviews: z.array(z.object({ name: z.string().min(1), rank: z.int().min(1).max(100) }))
      }))
    })
  })
})

let cachedRanks: ReadonlyMap<string, number> | null = null
let refreshAfter = 0
let pendingRefresh: Promise<ReadonlyMap<string, number> | null> | undefined

export function normalizeCommanderName(name: string) {
  return name.normalize('NFC').replaceAll('’', '\'').trim().toLowerCase()
}

// Scryfall can append a back face, a meld result, or a repeated name to a single card.
function frontFaceName(name: string) {
  return normalizeCommanderName(name.split('//', 1)[0] ?? name)
}

export function getCommanderRank(ranks: ReadonlyMap<string, number>, name: string, partner?: string) {
  const commanderName = frontFaceName(name)
  if (!partner) return ranks.get(normalizeCommanderName(name)) ?? ranks.get(commanderName) ?? null

  const partnerName = frontFaceName(partner)
  return ranks.get(`${commanderName} // ${partnerName}`)
    ?? ranks.get(`${partnerName} // ${commanderName}`)
    ?? null
}

async function refreshRanks() {
  try {
    const response = await fetch(TOP_COMMANDERS_URL, { signal: AbortSignal.timeout(5000) })
    if (!response.ok) throw new Error(`EDHREC returned ${response.status}`)

    const { container } = topCommandersSchema.parse(await response.json())
    const entries = container.json_dict.cardlists.find(list => list.tag === 'past2years')?.cardviews
    if (entries?.length !== 100 || new Set(entries.map(entry => entry.rank)).size !== 100) {
      throw new Error('EDHREC did not return a complete top 100')
    }

    cachedRanks = new Map(entries.map(({ name, rank }) => [normalizeCommanderName(name), rank]))
    refreshAfter = Date.now() + CACHE_DURATION
  } catch (error) {
    console.warn('Could not refresh the EDHREC commander ranks', error)
    refreshAfter = Date.now() + RETRY_DELAY
  }

  return cachedRanks
}

export async function getEdhrecCommanderRanks() {
  if (Date.now() < refreshAfter) return cachedRanks

  pendingRefresh ??= refreshRanks().finally(() => {
    pendingRefresh = undefined
  })
  return pendingRefresh
}
