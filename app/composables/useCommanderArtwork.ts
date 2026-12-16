import type { Ref } from 'vue'

type ArtworkImageRef = Readonly<Ref<{ readonly failed: boolean } | null>>

export function useCommanderArtwork(commanderImage: ArtworkImageRef, secondaryImage: ArtworkImageRef) {
  return computed(() => !!(commanderImage.value?.failed || secondaryImage.value?.failed))
}
