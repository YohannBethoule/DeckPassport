<script setup lang="ts">
import { ref } from 'vue'
import { DESCRIPTION_MAX_LENGTH, type InsertDeckWithCommander } from '#shared/schemas/deck'
import { insertDeckWithCommanderFormSchema } from '#shared/schemas/deck'
import { type ChromaticColor, CHROMATIC_COLORS, type ManaColor } from '#shared/schemas/commander'
import type { ScryfallCard } from '~/composables/useScryfall'

const props = withDefaults(defineProps<{
  initialValues?: InsertDeckWithCommander
  submitLabel?: string
}>(), {
  submitLabel: 'Generate Passport'
})

const { useSession } = useAuth()
const session = useSession()

const form = ref({
  commanderName: props.initialValues?.commanderName ?? '',
  title: props.initialValues?.title ?? '',
  imageUrl: props.initialValues?.imageUrl ?? '',
  bracket: props.initialValues?.bracket as number | undefined,
  colors: props.initialValues?.colors ?? [] as ManaColor[],
  description: props.initialValues?.description ?? '',
  winCondition: props.initialValues?.winCondition ?? '',
  coreCards: props.initialValues?.coreCards ?? [],
  archetypes: props.initialValues?.archetypes ?? [] as number[],
  deckListUrl: props.initialValues?.deckListUrl ?? '',
  isPrivate: props.initialValues?.isPrivate ?? false,
  partnerCommanderName: props.initialValues?.partnerCommanderName,
  partnerImageUrl: props.initialValues?.partnerImageUrl,
  partnerColors: props.initialValues?.partnerColors,
  backgroundName: props.initialValues?.backgroundName,
  backgroundImageUrl: props.initialValues?.backgroundImageUrl,
  backgroundColors: props.initialValues?.backgroundColors,
  commanderDefaultImageUrl: props.initialValues?.commanderDefaultImageUrl,
  partnerDefaultImageUrl: props.initialValues?.partnerDefaultImageUrl,
  backgroundDefaultImageUrl: props.initialValues?.backgroundDefaultImageUrl
})

const partnerMode = ref<PartnerMode>(
  props.initialValues?.partnerCommanderName
    ? PARTNER
    : props.initialValues?.backgroundName
      ? BACKGROUND
      : false
)

const { searchCommanders } = useScryfall()
const { searchCommanders: searchPartnerCommanders, searchBackgrounds } = useScryfall()

const deckColorIdentity = computed(() => {
  const allColors = [
    ...form.value.colors,
    ...(form.value.partnerColors ?? []),
    ...(form.value.backgroundColors ?? [])
  ]
  return [...new Set(allColors)]
})

function updateCommanderColors(mainCard: ScryfallCard | null) {
  const colors = mainCard?.color_identity.filter(
    (c): c is ChromaticColor => (CHROMATIC_COLORS as readonly string[]).includes(c)
  ) ?? []
  form.value.colors = colors.length ? colors : ['C']
}

function getDefaultTitle(mainCard: ScryfallCard | null, partnerCard: ScryfallCard | null) {
  const mainName = mainCard?.name
  const partnerName = partnerCard?.name
  if (mainName && partnerName) return `${mainName} & ${partnerName}`
  if (mainName) return mainName
  return ''
}

function updateTitleIfDefault(previousDefault: string, mainCard: ScryfallCard | null, partnerCard: ScryfallCard | null) {
  if (!form.value.title || form.value.title === previousDefault) {
    form.value.title = getDefaultTitle(mainCard, partnerCard)
  }
}

const commander = useCardSearch({
  searchFn: searchCommanders,
  onSelect(card, imageUrl) {
    const prevDefault = getDefaultTitle(commander.selectedCard.value, partner.selectedCard.value)
    if (imageUrl) {
      form.value.imageUrl = imageUrl
      form.value.commanderDefaultImageUrl = imageUrl
    }
    updateCommanderColors(card)
    updateTitleIfDefault(prevDefault, card, partner.selectedCard.value)
  }
})

const partner = useCardSearch({
  searchFn: (query: string) => {
    const search = partnerMode.value === BACKGROUND ? searchBackgrounds : searchPartnerCommanders
    return search(query)
  },
  onSelect(card, imageUrl) {
    const prevDefault = getDefaultTitle(commander.selectedCard.value, null)
    if (partnerMode.value === BACKGROUND) {
      form.value.backgroundName = card.name
      if (imageUrl) {
        form.value.backgroundImageUrl = imageUrl
        form.value.backgroundDefaultImageUrl = imageUrl
      }
      form.value.backgroundColors = card.color_identity.filter(
        (c): c is ChromaticColor => (CHROMATIC_COLORS as readonly string[]).includes(c)
      )
      if (!form.value.backgroundColors.length) {
        form.value.backgroundColors = ['C']
      }
    } else {
      form.value.partnerCommanderName = card.name
      if (imageUrl) {
        form.value.partnerImageUrl = imageUrl
        form.value.partnerDefaultImageUrl = imageUrl
      }
      form.value.partnerColors = card.color_identity.filter(
        (c): c is ChromaticColor => (CHROMATIC_COLORS as readonly string[]).includes(c)
      )
      if (!form.value.partnerColors.length) {
        form.value.partnerColors = ['C']
      }
    }
    updateTitleIfDefault(prevDefault, commander.selectedCard.value, card)
  }
})

function onCommanderPrintSelect(print: ScryfallCard) {
  const imageUrl = commander.selectPrint(print)
  if (imageUrl) form.value.imageUrl = imageUrl
}

function onPartnerPrintSelect(print: ScryfallCard) {
  const imageUrl = partner.selectPrint(print)
  if (!imageUrl) return
  if (partnerMode.value === BACKGROUND) {
    form.value.backgroundImageUrl = imageUrl
  } else {
    form.value.partnerImageUrl = imageUrl
  }
}

function onCommanderFlip() {
  const imageUrl = commander.flip()
  if (imageUrl) form.value.imageUrl = imageUrl
}

function onPartnerFlip() {
  const imageUrl = partner.flip()
  if (!imageUrl) return
  if (partnerMode.value === BACKGROUND) {
    form.value.backgroundImageUrl = imageUrl
  } else {
    form.value.partnerImageUrl = imageUrl
  }
}

if (props.initialValues) {
  onMounted(async () => {
    const promises: Promise<void>[] = []
    if (props.initialValues!.commanderName) {
      promises.push(commander.initializeFromName(props.initialValues!.commanderName))
    }
    const partnerName = props.initialValues!.partnerCommanderName ?? props.initialValues!.backgroundName
    if (partnerName) {
      promises.push(partner.initializeFromName(partnerName))
    }
    await Promise.all(promises)
  })
}

function onTogglePartner(mode: 'partner' | 'background') {
  const prevDefault = getDefaultTitle(commander.selectedCard.value, partner.selectedCard.value)
  partner.clear()
  form.value.partnerCommanderName = undefined
  form.value.partnerImageUrl = undefined
  form.value.partnerColors = undefined
  form.value.partnerDefaultImageUrl = undefined
  form.value.backgroundName = undefined
  form.value.backgroundImageUrl = undefined
  form.value.backgroundColors = undefined
  form.value.backgroundDefaultImageUrl = undefined
  updateTitleIfDefault(prevDefault, commander.selectedCard.value, null)
  if (partnerMode.value === mode) {
    partnerMode.value = false
  } else {
    partnerMode.value = mode
  }
}

const { data: bracketOptions } = await useFetch('/api/brackets', {
  transform: (brackets: { id: number, name: string, description: string | null }[]) =>
    brackets.map(b => ({ label: `Bracket ${b.id} - ${b.name}`, value: b.id, description: b.description ?? undefined }))
})

const { data: archetypeOptions } = await useFetch('/api/archetypes', {
  transform: (archetypes: { id: number, name: string, description: string | null }[]) =>
    archetypes.map(a => ({ label: a.name, value: a.id, description: a.description ?? undefined }))
})

const secondArchetypeOptions = computed(() => {
  if (!archetypeOptions.value) return []
  return archetypeOptions.value.filter(a => a.value !== form.value.archetypes[0])
})

const submitting = ref(false)

const emit = defineEmits<{
  submit: [data: InsertDeckWithCommander]
}>()

function onSubmit() {
  submitting.value = true
  emit('submit', { ...form.value } as InsertDeckWithCommander)
}
</script>

<template>
  <UForm
    :schema="insertDeckWithCommanderFormSchema"
    :state="form"
    class="max-w-2xl mx-auto space-y-6"
    @submit="onSubmit"
  >
    <DeckFormCardSearch
      v-model="form.commanderName"
      label="Commander Name"
      name="commanderName"
      placeholder="e.g. Atraxa, Praetors' Voice"
      :search-results="commander.searchResults.value"
      :errors="commander.errors"
      :prints="commander.prints.value"
      :loading-prints="commander.loadingPrints.value"
      :selected-image-url="form.imageUrl"
      :is-double-faced="commander.isDoubleFaced.value"
      :face-index="commander.currentFaceIndex.value"
      @search="commander.onSearch"
      @select="commander.onCardSelect"
      @select-print="onCommanderPrintSelect"
      @flip="onCommanderFlip"
    />

    <DeckFormPartnerToggle
      :partner-mode="partnerMode"
      @toggle="onTogglePartner"
    />

    <template v-if="partnerMode === PARTNER">
      <DeckFormCardSearch
        v-model="form.partnerCommanderName"
        label="Partner Commander Name"
        name="partnerCommanderName"
        placeholder="e.g. Tymna the Weaver"
        :search-results="partner.searchResults.value"
        :errors="partner.errors"
        :prints="partner.prints.value"
        :loading-prints="partner.loadingPrints.value"
        :selected-image-url="form.partnerImageUrl"
        :is-double-faced="partner.isDoubleFaced.value"
        :face-index="partner.currentFaceIndex.value"
        @search="partner.onSearch"
        @select="partner.onCardSelect"
        @select-print="onPartnerPrintSelect"
        @flip="onPartnerFlip"
      />
    </template>

    <template v-if="partnerMode === BACKGROUND">
      <DeckFormCardSearch
        v-model="form.backgroundName"
        label="Background Name"
        name="backgroundName"
        placeholder="e.g. Far Traveler"
        :search-results="partner.searchResults.value"
        :errors="partner.errors"
        :prints="partner.prints.value"
        :loading-prints="partner.loadingPrints.value"
        :selected-image-url="form.backgroundImageUrl"
        :is-double-faced="partner.isDoubleFaced.value"
        :face-index="partner.currentFaceIndex.value"
        @search="partner.onSearch"
        @select="partner.onCardSelect"
        @select-print="onPartnerPrintSelect"
        @flip="onPartnerFlip"
      />
    </template>

    <UFormField
      label="Deck Title"
      name="title"
      required
    >
      <UInput
        v-model="form.title"
        placeholder="e.g. Songs of Bombadil"
        class="w-full"
      />
    </UFormField>

    <UFormField
      label="Bracket"
      name="bracket"
      required
    >
      <USelect
        v-model="form.bracket"
        :items="bracketOptions ?? []"
        placeholder="Select a bracket"
        class="w-full"
        :ui="{ itemLabel: 'block w-full truncate', itemDescription: 'hidden' }"
      >
        <template #item-label="{ item }">
          <DropdownItemWithTooltip
            v-if="item && typeof item === 'object'"
            :label="item.label ?? ''"
            :description="item.description"
          />
        </template>
      </USelect>
    </UFormField>

    <div class="grid grid-cols-2 gap-4">
      <UFormField
        label="Primary Archetype"
        name="archetypes[0]"
      >
        <USelect
          v-model="form.archetypes[0]"
          :items="archetypeOptions ?? []"
          placeholder="Select an archetype"
          class="w-full"
          :ui="{ itemLabel: 'block w-full truncate', itemDescription: 'hidden' }"
        >
          <template #item-label="{ item }">
            <DropdownItemWithTooltip
              :label="item.label"
              :description="item.description"
            />
          </template>
        </USelect>
      </UFormField>

      <UFormField
        label="Secondary Archetype"
        name="archetypes[1]"
      >
        <USelect
          v-model="form.archetypes[1]"
          :items="secondArchetypeOptions"
          placeholder="Select an archetype"
          class="w-full"
          :disabled="!form.archetypes[0]"
          :ui="{ itemLabel: 'block w-full truncate', itemDescription: 'hidden' }"
        >
          <template #item-label="{ item }">
            <DropdownItemWithTooltip
              :label="item.label"
              :description="item.description"
            />
          </template>
        </USelect>
      </UFormField>
    </div>

    <UFormField
      label="Short Description / Lore"
      name="description"
      :hint="DESCRIPTION_MAX_LENGTH + ' max characters'"
      required
    >
      <UTextarea
        v-model="form.description"
        placeholder="Give a quick presentation of the lore and gameplay of your deck"
        :rows="3"
        class="w-full"
        :maxlength="DESCRIPTION_MAX_LENGTH"
        minlength="0"
      />
    </UFormField>

    <UFormField
      label="How does it win?"
      name="winCondition"
      :hint="DESCRIPTION_MAX_LENGTH + ' max characters'"
      required
    >
      <UTextarea
        v-model="form.winCondition"
        placeholder="e.g. Infinite combo with X + Y, or commander damage..."
        :rows="2"
        class="w-full"
        :maxlength="DESCRIPTION_MAX_LENGTH"
        minlength="0"
      />
    </UFormField>

    <DeckFormCoreCards
      v-if="commander.selectedCard.value"
      v-model="form.coreCards"
      :color-identity="deckColorIdentity"
    />

    <UFormField
      label="Deck List URL"
      name="deckListUrl"
    >
      <UInput
        v-model="form.deckListUrl"
        placeholder="https://www.moxfield.com/decks/..."
        class="w-full"
      />
    </UFormField>

    <UFormField
      v-if="session?.data"
      name="isPrivate"
    >
      <UCheckbox
        v-model="form.isPrivate"
        label="Make this deck private"
        description="Private decks are only visible to you. They stay hidden from browse, search, and other players."
      />
    </UFormField>

    <div class="flex justify-end pt-4">
      <UButton
        type="submit"
        :label="submitLabel"
        icon="i-lucide-image"
        size="lg"
        :disabled="submitting"
        :loading="submitting"
      />
    </div>
  </UForm>
</template>
