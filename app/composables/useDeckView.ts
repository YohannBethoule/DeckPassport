import type { CoreCard, InsertDeckWithCommander } from '#shared/schemas/deck'
import type { ManaColor } from '#shared/schemas/commander'
import { MANA_COLORS } from '#shared/schemas/commander'

export type DeckViewData = InsertDeckWithCommander & { bracketName: string }

type RawDeck = {
  id: number
  title: string
  description: string
  winCondition: string
  coreCards: CoreCard[] | null
  deckListUrl: string | null
  isPrivate: boolean
  isFavorite: boolean
  commander: { id: number, name: string, imageUrl: string | null, colors: string[] }
  partnerCommander: { id: number, name: string, imageUrl: string | null, colors: string[] } | null
  background: { id: number, name: string, imageUrl: string | null, colors: string[] } | null
  bracket: { id: number, name: string }
  archetypes: { archetypeId: number, archetype: { name: string } }[] | null
  commanderPrints: { commanderId: number, commanderPrintUri: string }[] | null
  backgroundPrints: { backgroundId: number, backgroundPrintUri: string }[] | null
}

function mergeColors(...colorArrays: (string[] | undefined)[]): ManaColor[] {
  const colorSet = new Set(colorArrays.flatMap(c => c ?? []))
  return MANA_COLORS.filter(c => colorSet.has(c)) as ManaColor[]
}

function getCommanderPrintUri(d: RawDeck, commanderId: number): string | undefined {
  return d.commanderPrints?.find(p => p.commanderId === commanderId)?.commanderPrintUri
}

export function toDeckView(d: RawDeck): { deck: DeckViewData, archetypeNames: string[] } {
  const commanderPrintUri = getCommanderPrintUri(d, d.commander.id)
  const partnerPrintUri = d.partnerCommander ? getCommanderPrintUri(d, d.partnerCommander.id) : undefined

  const backgroundPrintUri = d.background
    ? d.backgroundPrints?.find(p => p.backgroundId === d.background!.id)?.backgroundPrintUri
    : undefined

  return {
    deck: {
      commanderName: d.commander.name,
      imageUrl: commanderPrintUri ?? d.commander.imageUrl ?? '',
      commanderDefaultImageUrl: commanderPrintUri ? (d.commander.imageUrl ?? undefined) : undefined,
      colors: mergeColors(d.commander.colors, d.partnerCommander?.colors, d.background?.colors),
      title: d.title,
      bracket: d.bracket.id,
      bracketName: d.bracket.name,
      description: d.description,
      winCondition: d.winCondition,
      coreCards: d.coreCards ?? [],
      deckListUrl: d.deckListUrl ?? '',
      isPrivate: d.isPrivate,
      isFavorite: d.isFavorite,
      partnerCommanderName: d.partnerCommander?.name,
      partnerImageUrl: partnerPrintUri ?? d.partnerCommander?.imageUrl ?? undefined,
      partnerDefaultImageUrl: partnerPrintUri ? (d.partnerCommander?.imageUrl ?? undefined) : undefined,
      partnerColors: d.partnerCommander?.colors as ManaColor[] | undefined,
      backgroundName: d.background?.name,
      backgroundImageUrl: backgroundPrintUri ?? d.background?.imageUrl ?? undefined,
      backgroundColors: d.background?.colors as ManaColor[] | undefined,
      backgroundDefaultImageUrl: backgroundPrintUri ? (d.background?.imageUrl ?? undefined) : undefined,
      archetypes: d.archetypes?.map(a => a.archetypeId) ?? []
    },
    archetypeNames: (d.archetypes ?? []).map(a => a.archetype.name)
  }
}
