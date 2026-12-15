interface ScryfallImageUris {
  small: string
  normal: string
  large: string
  png: string
  art_crop: string
  border_crop: string
}

interface ScryfallCardFace {
  name: string
  mana_cost: string
  type_line: string
  oracle_text?: string
  colors: string[]
  image_uris?: ScryfallImageUris
}

export interface ScryfallCard {
  name: string
  image_uris?: ScryfallImageUris
  card_faces?: ScryfallCardFace[]
  colors: string[]
  color_identity: string[]
  mana_cost: string
  type_line: string
  oracle_text?: string
  keywords: string[]
  legalities: Record<string, string>
  scryfall_uri: string
  prints_search_uri?: string
  set_name?: string
  collector_number?: string
}

export function getCardImageUri(card: ScryfallCard, size: keyof ScryfallImageUris = 'normal'): string | undefined {
  return card.image_uris?.[size] ?? card.card_faces?.[0]?.image_uris?.[size]
}

export function getCardFaceImageUri(card: ScryfallCard, faceIndex: number, size: keyof ScryfallImageUris = 'normal'): string | undefined {
  if (card.card_faces?.[faceIndex]?.image_uris) {
    return card.card_faces[faceIndex].image_uris?.[size]
  }
  return card.image_uris?.[size]
}

export function isDoubleFacedCard(card: ScryfallCard): boolean {
  const faces = card.card_faces
  return !!(faces && faces.length >= 2 && faces[0]?.image_uris && faces[1]?.image_uris)
}

interface SearchResponse {
  object: string
  total_cards: number
  data: ScryfallCard[]
}

const SCRYFALL_API = 'https://api.scryfall.com'
const SCRYFALL_REQUEST_TIMEOUT_MS = 5000

function fetchScryfall<T>(url: string, query: Record<string, string>) {
  return $fetch<T>(url, {
    query,
    signal: AbortSignal.timeout(SCRYFALL_REQUEST_TIMEOUT_MS)
  })
}

function isNotFound(error: unknown): boolean {
  return typeof error === 'object' && error !== null && 'statusCode' in error && error.statusCode === 404
}

function debouncedSearch(filter: string) {
  let cancelPending: (() => void) | undefined

  return async (query: string): Promise<ScryfallCard[]> => {
    cancelPending?.()
    if (query.length < 2) return []

    return new Promise((resolve, reject) => {
      const timer = setTimeout(async () => {
        cancelPending = undefined
        try {
          const response = await fetchScryfall<SearchResponse>(
            `${SCRYFALL_API}/cards/search`,
            { q: `${query} ${filter}`, order: 'name' }
          )
          resolve(response.data)
        } catch (error) {
          if (isNotFound(error)) resolve([])
          else reject(error)
        }
      }, 300)
      cancelPending = () => {
        clearTimeout(timer)
        cancelPending = undefined
        resolve([])
      }
    })
  }
}

export function useScryfall() {
  const searchCommanders = debouncedSearch('is:commander')
  const searchBackgrounds = debouncedSearch('t:background')

  const debouncedCardSearch = debouncedSearch('')

  async function searchCards(query: string, colorIdentity: string[]): Promise<ScryfallCard[]> {
    const colors = colorIdentity.filter(c => c !== 'C').join('')
    const colorFilter = colors.length ? `id<=${colors}` : 'id<=C'
    try {
      return await debouncedCardSearch(`${colorFilter} legal:commander ${query}`)
    } catch {
      return []
    }
  }

  async function fetchCardByName(name: string): Promise<ScryfallCard | null> {
    try {
      return await fetchScryfall<ScryfallCard>(
        `${SCRYFALL_API}/cards/named`,
        { exact: name }
      )
    } catch (error) {
      if (isNotFound(error)) return null
      throw error
    }
  }

  async function fetchPrints(printsSearchUri: string): Promise<ScryfallCard[]> {
    const response = await fetchScryfall<SearchResponse>(printsSearchUri, {
      unique: 'prints',
      order: 'released'
    })
    return response.data
  }

  return { searchCommanders, searchBackgrounds, searchCards, fetchCardByName, fetchPrints }
}
