import { eq } from 'drizzle-orm'
import { requireAuth } from '../../utils/auth'
import { checkDeckOwnership, resolveDeckCards, updateArchetypes, updatePrints } from '../../utils/deck'
import { withPlayerTitleUpdate } from '../../utils/playerTitle'
import { decks } from '#server/database/schema'
import { insertDeckWithCommanderSchema } from '#shared/schemas/deck'

export default defineEventHandler(async (event) => {
  const id = Number(getRouterParam(event, 'id'))

  if (!Number.isInteger(id) || id < 1) {
    throw createError({ statusCode: 400, statusMessage: 'Invalid deck ID' })
  }

  const user = await requireAuth(event)

  await checkDeckOwnership(id, user.id)

  const input = await readValidatedBody(event, body => insertDeckWithCommanderSchema.parseAsync(body))
  const { archetypes, deck } = input

  const { cardIds, prints } = await resolveDeckCards(input)

  return withPlayerTitleUpdate(user.id, async (tx) => {
    const [updated] = await tx.update(decks).set({
      ...deck,
      bracketId: deck.bracket,
      ...cardIds,
      updatedAt: new Date()
    })
      .where(eq(decks.id, id))
      .returning({ id: decks.id })
    if (!updated) throw createError({ statusCode: 404, statusMessage: 'Deck not found' })

    await updateArchetypes(tx, id, archetypes)
    await updatePrints(tx, id, prints)
    return id
  })
})
