<script setup lang="ts">
const { page, filters, searchParams } = useDeckBrowsing()
const size = 12

const { data, status } = await useFetch('/api/decks/search', {
  query: computed(() => ({
    sort: 'createdAt',
    order: 'desc',
    size,
    ...searchParams.value
  }))
})

const decks = computed(() => {
  if (!data.value?.items) return []
  return data.value.items.map(d => ({
    id: d.id,
    ...toDeckView(d)
  }))
})

useSeoMeta({
  title: 'Browse Decks - EDH DeckPassport',
  description: 'Browse all EDH commander deck passports created by the community.'
})
</script>

<template>
  <UContainer>
    <UPageHeader
      title="Browse Decks"
      description="Explore deck passports created by the community."
    />

    <DeckFilters
      v-model="filters"
      :total="data?.total"
    />

    <AffiliateBanner
      placement="browse-page"
      class="my-4"
    />

    <DeckList
      v-model:page="page"
      :decks="decks"
      :total="data?.total ?? 0"
      :size="size"
      :status="status"
      empty-message="No decks match your filters."
      empty-button-label="Create a deck"
    />
  </UContainer>
</template>
