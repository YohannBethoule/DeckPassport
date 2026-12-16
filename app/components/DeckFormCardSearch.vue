<script setup lang="ts">
import type { ScryfallCard } from '~/composables/useScryfall'
import type { CardSearchErrors } from '~/composables/useCardSearch'

defineProps<{
  label: string
  name: string
  placeholder: string
  modelValue?: string
  searchResults: ScryfallCard[]
  errors: CardSearchErrors
  prints: ScryfallCard[]
  loadingPrints: boolean
  selectedImageUrl?: string
  isDoubleFaced?: boolean
  faceIndex?: number
}>()

const emit = defineEmits<{
  'update:modelValue': [value: string]
  'search': [query: string]
  'select': [name: string]
  'selectPrint': [print: ScryfallCard]
  'flip': []
}>()

const searchErrorMessage = 'Scryfall search is unavailable. Try again in a moment.'
</script>

<template>
  <UFormField
    :label="label"
    :name="name"
    :required="name === 'commanderName'"
  >
    <div class="flex gap-2 items-center">
      <UInputMenu
        :model-value="modelValue"
        :items="searchResults.map((c: ScryfallCard) => c.name)"
        :placeholder="placeholder"
        class="flex-1"
        @update:search-term="emit('search', $event)"
        @update:model-value="(v: string) => { emit('update:modelValue', v); emit('select', v) }"
      >
        <template
          v-if="errors.search"
          #empty
        >
          {{ searchErrorMessage }}
        </template>
      </UInputMenu>
      <UButton
        v-if="isDoubleFaced"
        type="button"
        icon="i-lucide-flip-horizontal-2"
        variant="outline"
        size="sm"
        title="Flip card"
        @click="emit('flip')"
      />
    </div>
    <p
      v-if="errors.search || errors.cardLookup"
      class="mt-2 text-sm text-error"
      role="alert"
    >
      {{ errors.search ? searchErrorMessage : 'Could not load the selected card details from Scryfall. Try again in a moment.' }}
    </p>
  </UFormField>

  <UFormField
    v-if="prints.length > 0 || loadingPrints || errors.prints"
    label="Select Print"
    :name="`${name}Print`"
  >
    <p
      v-if="errors.prints"
      class="text-sm text-error"
      role="alert"
    >
      Could not load card prints from Scryfall. Try again in a moment.
    </p>
    <PrintSelector
      v-else
      :prints="prints"
      :loading="loadingPrints"
      :selected-image-url="selectedImageUrl"
      :face-index="faceIndex"
      @select="emit('selectPrint', $event)"
    />
  </UFormField>
</template>
