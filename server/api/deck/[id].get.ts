import { eq } from 'drizzle-orm'
import { db } from '../../database'
import { auth } from '../../utils/auth'
import { decks } from '#server/database/schema'

export default defineEventHandler(async (event) => {
  const id = Number(getRouterParam(event, 'id'))

  if (!Number.isInteger(id) || id < 1) {
    throw createError({ statusCode: 400, statusMessage: 'Invalid deck ID' })
  }

  const deck = await db.query.decks.findFirst({
    where: eq(decks.id, id),
    with: {
      archetypes: {
        with: { archetype: true },
        orderBy: (decksToArchetypes, { asc }) => [asc(decksToArchetypes.order)]
      },
      bracket: true,
      commander: true,
      partnerCommander: true,
      background: true,
      commanderPrints: true,
      backgroundPrints: true,
      user: true
    }
  })

  if (!deck) {
    throw createError({ statusCode: 404, statusMessage: 'Deck not found' })
  }

  if (deck.isPrivate) {
    const session = await auth.api.getSession({ headers: event.headers }).catch(() => null)
    if (deck.userId !== session?.user?.id) {
      throw createError({ statusCode: 404, statusMessage: 'Deck not found' })
    }
  }

  return deck
})
