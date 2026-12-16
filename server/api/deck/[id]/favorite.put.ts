import { requireAuth } from '#server/utils/auth'
import { checkDeckOwnership } from '#server/utils/deck'
import { withPlayerTitleUpdate } from '#server/utils/playerTitle'
import { decks } from '#server/database/schema'
import { eq } from 'drizzle-orm'

export default defineEventHandler(async (event) => {
  const id = Number(getRouterParam(event, 'id'))
  const query = getQuery(event)
  const isFavorite = query.isFavorite === 'true'

  if (!Number.isInteger(id) || id < 1) {
    throw createError({ statusCode: 400, statusMessage: 'Invalid deck ID' })
  }

  const user = await requireAuth(event)

  await checkDeckOwnership(id, user.id)

  await withPlayerTitleUpdate(user.id, async (tx) => {
    await tx.update(decks).set({ isFavorite }).where(eq(decks.id, id))
  })

  return { success: true }
})
