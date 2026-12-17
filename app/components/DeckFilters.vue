<script setup lang="ts">
import type { DeckFilterValues } from '~/composables/useDeckBrowsing'
import { FILTER_MODES } from '#shared/schemas/filter'

const props = defineProps<{
  total?: number
}>()

const filters = defineModel<DeckFilterValues>({ required: true })

function field<K extends keyof DeckFilterValues>(key: K) {
  return computed({
    get: () => filters.value[key],
    set: (value: DeckFilterValues[K]) => {
      filters.value = { ...filters.value, [key]: value }
    }
  })
}

const selectedCommanderId = field('commanderId')
const selectedColors = field('colors')
const colorMode = field('colorMode')
const selectedBracketId = field('bracketId')
const selectedArchetypeIds = field('archetypeIds')
const archetypeMode = field('archetypeMode')
const commanderSearchQuery = ref('')

const { data: commanderResults } = await useFetch('/api/commanders/search', {
  query: computed(() => selectedCommanderId.value
    ? { id: selectedCommanderId.value }
    : { q: commanderSearchQuery.value }),
  default: () => []
})

const selectedCommanderName = computed(() =>
  commanderResults.value.find(c => c.id === selectedCommanderId.value)?.name ?? '#' + selectedCommanderId.value
)

const commanderOptions = computed(() => {
  return (commanderResults.value || []).map(c => ({
    label: c.name,
    value: c.id
  }))
})

const { data: bracketsData } = await useFetch('/api/brackets')
const { data: archetypesData } = await useFetch('/api/archetypes')

const bracketOptions = computed(() => {
  return (bracketsData.value || []).map(b => ({
    label: `${b.id}\u00A0-\u00A0${b.name}`,
    value: b.id
  }))
})

const archetypeOptions = computed(() => {
  return (archetypesData.value || []).map(a => ({
    label: a.name,
    value: a.id
  }))
})

const colorOptions = [
  { label: 'White', value: 'W' },
  { label: 'Blue', value: 'U' },
  { label: 'Black', value: 'B' },
  { label: 'Red', value: 'R' },
  { label: 'Green', value: 'G' },
  { label: 'Colorless', value: 'C' }
]

const hasActiveFilters = computed(() => {
  return selectedCommanderId.value
    || selectedColors.value.length > 0
    || selectedBracketId.value
    || selectedArchetypeIds.value.length > 0
})

function clearFilters() {
  commanderSearchQuery.value = ''
  filters.value = {
    commanderId: undefined,
    bracketId: undefined,
    colors: [],
    colorMode: FILTER_MODES[0],
    archetypeIds: [],
    archetypeMode: FILTER_MODES[0]
  }
}

function clearCommander() {
  commanderSearchQuery.value = ''
  selectedCommanderId.value = undefined
}

function clearBracket() {
  selectedBracketId.value = undefined
}
</script>

<template>
  <div class="space-y-4 pb-4">
    <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
      <!-- Commander filter -->
      <div class="space-y-2">
        <label class="text-sm font-medium">Commander</label>
        <div
          v-if="selectedCommanderId"
          class="flex items-center gap-2"
        >
          <UBadge
            :label="selectedCommanderName"
            color="primary"
            variant="subtle"
            size="lg"
          />
          <UButton
            icon="i-lucide-x"
            size="xs"
            variant="ghost"
            color="neutral"
            @click="clearCommander"
          />
        </div>
        <UInputMenu
          v-else
          v-model:search-term="commanderSearchQuery"
          :items="commanderOptions"
          placeholder="Search commanders..."
          value-key="value"
          class="w-full"
          @update:model-value="selectedCommanderId = $event"
        />
      </div>

      <!-- Color filter -->
      <div class="space-y-2">
        <label class="text-sm font-medium">Colors</label>
        <USelectMenu
          v-model="selectedColors"
          :items="colorOptions"
          value-key="value"
          multiple
          placeholder="Any color"
          class="w-full"
        >
          <template #item-leading="{ item }">
            <IconsWhiteMana
              v-if="item?.value === 'W'"
              class="size-5"
            />
            <IconsBlueMana
              v-else-if="item?.value === 'U'"
              class="size-5"
            />
            <IconsBlackMana
              v-else-if="item?.value === 'B'"
              class="size-5"
            />
            <IconsRedMana
              v-else-if="item?.value === 'R'"
              class="size-5"
            />
            <IconsGreenMana
              v-else-if="item?.value === 'G'"
              class="size-5"
            />
            <IconsColorlessMana
              v-else-if="item?.value === 'C'"
              class="size-5"
            />
          </template>
        </USelectMenu>
        <FilterModeToggle
          v-if="selectedColors.length > 0"
          v-model="colorMode"
        />
      </div>

      <!-- Bracket filter -->
      <div class="space-y-2">
        <label class="text-sm font-medium">Bracket</label>
        <div class="flex items-center gap-2">
          <USelectMenu
            v-model="selectedBracketId"
            :items="bracketOptions"
            value-key="value"
            placeholder="Any bracket"
            class="w-full"
          />
          <UButton
            v-if="selectedBracketId"
            icon="i-lucide-x"
            size="xs"
            variant="ghost"
            color="neutral"
            @click="clearBracket"
          />
        </div>
      </div>

      <!-- Archetype filter -->
      <div class="space-y-2">
        <label class="text-sm font-medium">Archetypes</label>
        <USelectMenu
          v-model="selectedArchetypeIds"
          :items="archetypeOptions"
          value-key="value"
          multiple
          placeholder="Any archetype"
          class="w-full"
        />
        <FilterModeToggle
          v-if="selectedArchetypeIds.length > 0"
          v-model="archetypeMode"
        />
      </div>
    </div>

    <div
      v-if="hasActiveFilters"
      class="flex items-center gap-2"
    >
      <UButton
        label="Clear all filters"
        icon="i-lucide-x"
        variant="ghost"
        color="neutral"
        size="sm"
        @click="clearFilters"
      />
      <span class="text-sm text-muted">
        {{ props.total ?? 0 }} deck{{ (props.total ?? 0) !== 1 ? 's' : '' }} found
      </span>
    </div>
  </div>
</template>
