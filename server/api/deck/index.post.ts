import { auth } from '../../utils/auth'
import { resolveDeckCards, updateArchetypes, updatePrints } from '../../utils/deck'
import { withPlayerTitleUpdate } from '../../utils/playerTitle'
import { decks } from '#server/database/schema'
import { insertDeckWithCommanderSchema } from '#shared/schemas/deck'

export default defineEventHandler(async (event) => {
  const input = await readValidatedBody(event, body => insertDeckWithCommanderSchema.parseAsync(body))
  const { archetypes, deck } = input

  // Get user session if authenticated
  const session = await auth.api.getSession({
    headers: event.headers
  }).catch(() => null)
  const userId = session?.user?.id ?? null

  const { cardIds, prints } = await resolveDeckCards(input)

  return withPlayerTitleUpdate(userId, async (tx) => {
    const [created] = await tx.insert(decks).values({
      ...deck,
      bracketId: deck.bracket,
      ...cardIds,
      userId
    }).returning({ id: decks.id })

    const deckId = created!.id

    await updateArchetypes(tx, deckId, archetypes)
    await updatePrints(tx, deckId, prints)

    return deckId
  })
})
