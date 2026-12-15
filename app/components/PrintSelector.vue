<script setup lang="ts">
import { type ScryfallCard, getCardFaceImageUri } from '~/composables/useScryfall'

const props = defineProps<{
  prints: ScryfallCard[]
  loading: boolean
  selectedImageUrl?: string
  faceIndex?: number
}>()

const emit = defineEmits<{
  select: [print: ScryfallCard]
}>()

const imageError = ref(false)
watch([() => props.prints, () => props.faceIndex], () => {
  imageError.value = false
})
</script>

<template>
  <div
    v-if="loading"
    class="text-sm text-dimmed"
  >
    Loading prints...
  </div>
  <div
    v-else-if="prints.length > 0"
    class="flex gap-2 overflow-x-auto p-2"
  >
    <button
      v-for="print in prints"
      :key="print.scryfall_uri"
      type="button"
      class="shrink-0 rounded-lg overflow-hidden border-2 transition-all hover:scale-105 cursor-pointer"
      :class="getCardFaceImageUri(print, faceIndex ?? 0) === selectedImageUrl ? 'border-primary ring-2 ring-primary' : 'border-transparent opacity-70 hover:opacity-100'"
      :title="`${print.set_name} #${print.collector_number}`"
      @click="emit('select', print)"
    >
      <ScryfallImage
        :src="getCardFaceImageUri(print, faceIndex ?? 0, 'small')"
        :alt="`${print.set_name} #${print.collector_number}`"
        class="w-48 h-auto"
        @error="imageError = true"
      />
    </button>
  </div>
  <p
    v-if="imageError"
    class="text-sm text-error"
    role="alert"
  >
    Could not load some print images from Scryfall. Try again in a moment.
  </p>
</template>
