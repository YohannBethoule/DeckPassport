import { MANA_COLORS } from '#shared/schemas/commander'
import { FILTER_MODES } from '#shared/schemas/filter'
import type { LocationQuery } from 'vue-router'

function positiveInt(value: unknown) {
  const n = typeof value === 'string' ? Number(value) : NaN
  return Number.isInteger(n) && n > 0 && n <= 2147483647 ? n : undefined
}

function readFilters(query: LocationQuery) {
  const colors = typeof query.colors === 'string' ? query.colors.split(',') : []
  const ids = typeof query.archetypeIds === 'string' ? query.archetypeIds.split(',') : []
  return {
    commanderId: positiveInt(query.commanderId),
    bracketId: positiveInt(query.bracketId),
    colors: MANA_COLORS.filter(color => colors.includes(color)),
    colorMode: FILTER_MODES.find(mode => mode === query.colorMode) ?? FILTER_MODES[0],
    archetypeIds: ids.map(positiveInt).filter(id => id !== undefined),
    archetypeMode: FILTER_MODES.find(mode => mode === query.archetypeMode) ?? FILTER_MODES[0]
  }
}

export type DeckFilterValues = ReturnType<typeof readFilters>

function filterParams(filters: DeckFilterValues) {
  return {
    commanderId: filters.commanderId,
    bracketId: filters.bracketId,
    colors: filters.colors.join(',') || undefined,
    colorMode: filters.colors.length ? filters.colorMode : undefined,
    archetypeIds: filters.archetypeIds.join(',') || undefined,
    archetypeMode: filters.archetypeIds.length ? filters.archetypeMode : undefined
  }
}

export function useDeckBrowsing() {
  const route = useRoute()
  const router = useRouter()

  function replaceQuery(values: DeckFilterValues, page: number) {
    router.replace({
      query: { ...route.query, ...filterParams(values), page: page > 1 ? page : undefined },
      hash: route.hash
    })
  }

  const filters = computed({
    get: () => readFilters(route.query),
    set: (values: DeckFilterValues) => replaceQuery(values, 1)
  })
  const page = computed({
    get: () => positiveInt(route.query.page) ?? 1,
    set: (value: number) => replaceQuery(filters.value, value)
  })
  const searchParams = computed(() => ({ page: page.value, ...filterParams(filters.value) }))

  return { page, filters, searchParams }
}
