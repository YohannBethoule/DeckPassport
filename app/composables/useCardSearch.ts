import { type ScryfallCard, getCardImageUri, getCardFaceImageUri, isDoubleFacedCard } from '~/composables/useScryfall'

interface UseCardSearchOptions {
  searchFn: (query: string) => Promise<ScryfallCard[]>
  onSelect?: (card: ScryfallCard, imageUrl: string | undefined) => void
}

export interface CardSearchErrors {
  search: boolean
  cardLookup: boolean
  prints: boolean
}

export function useCardSearch({ searchFn, onSelect }: UseCardSearchOptions) {
  const { fetchPrints, fetchCardByName } = useScryfall()

  const searchResults = ref<ScryfallCard[]>([])
  const selectedCard = ref<ScryfallCard | null>(null)
  const prints = ref<ScryfallCard[]>([])
  const loadingPrints = ref(false)
  const errors = reactive<CardSearchErrors>({ search: false, cardLookup: false, prints: false })
  const currentFaceIndex = ref(0)
  let searchRequest = 0
  let cardRequest = 0

  const isDoubleFaced = computed(() =>
    selectedCard.value ? isDoubleFacedCard(selectedCard.value) : false
  )

  async function onSearch(query: string) {
    const request = ++searchRequest
    errors.search = false
    try {
      const results = await searchFn(query)
      if (request === searchRequest) searchResults.value = results
    } catch {
      if (request !== searchRequest) return
      searchResults.value = []
      errors.search = true
    }
  }

  async function onCardSelect(name: string) {
    if (!name) return
    const card = searchResults.value.find(c => c.name === name)
    if (!card) return

    const request = ++cardRequest
    errors.cardLookup = false
    selectedCard.value = card
    currentFaceIndex.value = 0
    const imageUrl = getCardImageUri(card)
    onSelect?.(card, imageUrl)

    await loadPrints(card, request)
  }

  async function loadPrints(card: ScryfallCard, request: number) {
    prints.value = []
    errors.prints = false
    loadingPrints.value = !!card.prints_search_uri
    if (card.prints_search_uri) {
      try {
        const results = await fetchPrints(card.prints_search_uri)
        if (request === cardRequest) prints.value = results
      } catch {
        if (request === cardRequest) errors.prints = true
      } finally {
        if (request === cardRequest) loadingPrints.value = false
      }
    }
  }

  async function initializeFromName(name: string) {
    if (!name) return
    const request = ++cardRequest
    let card: ScryfallCard | null
    try {
      card = await fetchCardByName(name)
    } catch {
      if (request === cardRequest) errors.cardLookup = true
      return
    }
    if (!card || request !== cardRequest) return

    selectedCard.value = card
    await loadPrints(card, request)
  }

  function selectPrint(print: ScryfallCard): string | undefined {
    currentFaceIndex.value = 0
    return getCardImageUri(print)
  }

  function flip(): string | undefined {
    if (!selectedCard.value || !isDoubleFaced.value) return
    currentFaceIndex.value = currentFaceIndex.value === 0 ? 1 : 0
    return getCardFaceImageUri(selectedCard.value, currentFaceIndex.value)
  }

  function clear() {
    searchRequest++
    cardRequest++
    selectedCard.value = null
    searchResults.value = []
    errors.search = false
    prints.value = []
    errors.prints = false
    errors.cardLookup = false
    loadingPrints.value = false
    currentFaceIndex.value = 0
  }

  return {
    searchResults,
    errors,
    selectedCard,
    prints,
    loadingPrints,
    currentFaceIndex,
    isDoubleFaced,
    onSearch,
    onCardSelect,
    selectPrint,
    flip,
    initializeFromName,
    clear
  }
}
