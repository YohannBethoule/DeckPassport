import { eq, isNotNull } from 'drizzle-orm'
import { db, type DbTransaction } from '../database'
import { playerTitles, playerTitleToUser, user } from '../database/schema'
import { getEdhrecCommanderRanks } from './edhrec'
import { determinePlayerTitle } from './playerTitleScore'

// The first slug with the highest score wins. Move a slug up to give it priority in ties.
const slugsInPriorityOrder = [
  'competitive',
  'not-top-100',
  'top-100',
  'not-ub',
  'ub',
  'mono-colored',
  'blue',
  'green',
  'white',
  'black',
  'red'
] as const

export type PlayerTitleSlug = typeof slugsInPriorityOrder[number]

async function updatePlayerTitle(tx: DbTransaction, userId: string, ranks: ReadonlyMap<string, number> | null) {
  const titles = await tx.select({ id: playerTitles.id, slug: playerTitles.slug })
    .from(playerTitles)
    .where(isNotNull(playerTitles.slug))
  const playerDecks = await tx.query.decks.findMany({
    where: (decks, { eq }) => eq(decks.userId, userId),
    columns: { bracketId: true },
    with: {
      commander: { columns: { name: true, colors: true, edhrecRank: true, isUniversesBeyond: true } },
      partnerCommander: { columns: { name: true, colors: true, edhrecRank: true, isUniversesBeyond: true } },
      background: { columns: { colors: true } }
    }
  })

  const titleIds = new Map(titles.flatMap(({ id, slug }) => slug === null ? [] : [[slug, id] as const]))
  const availableSlugs = slugsInPriorityOrder.filter(slug => titleIds.has(slug))
  const slug = determinePlayerTitle(availableSlugs, playerDecks, ranks)
  const titleId = slug === null ? undefined : titleIds.get(slug)

  if (titleId === undefined) {
    await tx.delete(playerTitleToUser).where(eq(playerTitleToUser.userId, userId))
    return
  }

  await tx.insert(playerTitleToUser).values({ userId, playerTitleId: titleId })
    .onConflictDoUpdate({ target: playerTitleToUser.userId, set: { playerTitleId: titleId } })
}

export async function withPlayerTitleUpdate<T>(userId: string | null, change: (tx: DbTransaction) => Promise<T>) {
  const ranks = userId ? await getEdhrecCommanderRanks() : null

  return db.transaction(async (tx) => {
    // Serialize deck changes for the same player so the stored title sees each committed change.
    if (userId) await tx.select({ id: user.id }).from(user).where(eq(user.id, userId)).for('no key update')
    const result = await change(tx)
    if (userId) await updatePlayerTitle(tx, userId, ranks)
    return result
  })
}
