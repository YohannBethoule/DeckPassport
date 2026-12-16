import { eq } from 'drizzle-orm'
import { db, type DbTransaction } from '../database'
import { backgrounds, commanders, decks, decksToArchetypes, decksToCommanderPrints, decksToBackgroundPrints } from '#server/database/schema'
import { updateCommanderMetadata } from './commanderMetadata'
import { getEdhrecCommanderRanks } from './edhrec'
import { getOriginalPrintingIsUniversesBeyond } from './scryfall'
import type { insertDeckWithCommanderSchema } from '#shared/schemas/deck'

export async function findOrCreateCommander(commander: { name: string, imageUrl?: string, colors: string[] }) {
  const [existing] = await db.select()
    .from(commanders)
    .where(eq(commanders.name, commander.name))
    .limit(1)

  const record = existing ?? (await db.insert(commanders).values({
    name: commander.name,
    imageUrl: commander.imageUrl ?? null,
    colors: commander.colors
  }).returning())[0]
  if (!record) throw new Error('Commander creation failed')
  const [ranks, originalPrintingFlag] = await Promise.all([
    getEdhrecCommanderRanks(),
    record.isUniversesBeyond ?? getOriginalPrintingIsUniversesBeyond(record.name)
  ])
  await updateCommanderMetadata(record, ranks, originalPrintingFlag)
  return record.id
}

export async function findOrCreateBackground(background: { name: string, imageUrl?: string, colors: string[] }) {
  const [existing] = await db.select()
    .from(backgrounds)
    .where(eq(backgrounds.name, background.name))
    .limit(1)

  if (existing) return existing.id

  const [created] = await db.insert(backgrounds).values({
    name: background.name,
    imageUrl: background.imageUrl ?? null,
    colors: background.colors
  }).returning({ id: backgrounds.id })

  return created!.id
}

export async function updateArchetypes(tx: DbTransaction, deckId: number, archetypes: number[]) {
  await tx.delete(decksToArchetypes).where(eq(decksToArchetypes.deckId, deckId))
  if (archetypes.length > 0) {
    await tx.insert(decksToArchetypes).values(
      archetypes.map((archetypeId, index) => ({
        deckId,
        archetypeId,
        order: index + 1
      }))
    )
  }
}

interface CardPrint {
  id: number
  printUri?: string
  imageUrl?: string
}

interface DeckPrints {
  commander: CardPrint
  partner?: CardPrint
  background?: CardPrint
}

export async function resolveDeckCards(input: ReturnType<typeof insertDeckWithCommanderSchema.parse>) {
  const { commander, partner, background } = input
  const commanderId = await findOrCreateCommander(commander)
  const partnerCommanderId = partner ? await findOrCreateCommander(partner) : null
  const backgroundId = background ? await findOrCreateBackground(background) : null

  const prints: DeckPrints = {
    commander: { id: commanderId, printUri: input.commanderPrintUri, imageUrl: commander.imageUrl },
    partner: partnerCommanderId ? { id: partnerCommanderId, printUri: input.partnerPrintUri, imageUrl: partner?.imageUrl } : undefined,
    background: backgroundId ? { id: backgroundId, printUri: input.backgroundPrintUri, imageUrl: background?.imageUrl } : undefined
  }
  return { cardIds: { commanderId, partnerCommanderId, backgroundId }, prints }
}

export async function updatePrints(tx: DbTransaction, deckId: number, { commander, partner, background }: DeckPrints) {
  await tx.delete(decksToCommanderPrints).where(eq(decksToCommanderPrints.deckId, deckId))
  const printEntries: { deckId: number, commanderId: number, commanderPrintUri: string }[] = []

  for (const card of [commander, partner]) {
    if (card?.printUri && card.printUri !== card.imageUrl) {
      printEntries.push({ deckId, commanderId: card.id, commanderPrintUri: card.printUri })
    }
  }

  if (printEntries.length > 0) {
    await tx.insert(decksToCommanderPrints).values(printEntries)
  }

  await tx.delete(decksToBackgroundPrints).where(eq(decksToBackgroundPrints.deckId, deckId))
  if (background?.printUri && background.printUri !== background.imageUrl) {
    await tx.insert(decksToBackgroundPrints).values({
      deckId,
      backgroundId: background.id,
      backgroundPrintUri: background.printUri
    })
  }
}

export async function checkDeckOwnership(deckId: number, userId: string) {
  const [existing] = await db.select({ userId: decks.userId })
    .from(decks)
    .where(eq(decks.id, deckId))
    .limit(1)

  if (!existing) {
    throw createError({ statusCode: 404, statusMessage: 'Deck not found' })
  }

  if (existing.userId !== userId) {
    throw createError({ statusCode: 403, statusMessage: 'You can only edit your own decks' })
  }
}
