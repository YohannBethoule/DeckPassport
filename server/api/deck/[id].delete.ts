import { eq } from 'drizzle-orm'
import { requireAuth } from '../../utils/auth'
import { checkDeckOwnership } from '../../utils/deck'
import { withPlayerTitleUpdate } from '../../utils/playerTitle'
import { decks } from '#server/database/schema'

export default defineEventHandler(async (event) => {
  const id = Number(getRouterParam(event, 'id'))

  if (!Number.isInteger(id) || id < 1) {
    throw createError({ statusCode: 400, statusMessage: 'Invalid deck ID' })
  }

  const user = await requireAuth(event)

  await checkDeckOwnership(id, user.id)

  await withPlayerTitleUpdate(user.id, async (tx) => {
    await tx.delete(decks).where(eq(decks.id, id))
  })

  return { success: true }
})
