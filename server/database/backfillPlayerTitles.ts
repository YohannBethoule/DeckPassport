import 'dotenv/config'
import { count, isNotNull } from 'drizzle-orm'
import { db } from './index'
import { playerTitles, playerTitleToUser, user } from './schema'
import { getEdhrecCommanderRanks } from '../utils/edhrec'
import { withPlayerTitleUpdate } from '../utils/playerTitle'

try {
  if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is required')

  const [titles] = await db.select({ count: count() }).from(playerTitles).where(isNotNull(playerTitles.slug))
  if (!titles?.count) throw new Error('No player titles are configured. Run pnpm db:seed first.')

  const players = await db.select({ id: user.id }).from(user)
  if (players.length && !await getEdhrecCommanderRanks()) {
    throw new Error('The EDHREC top 100 is unavailable. Try the title backfill again later.')
  }

  for (const player of players) {
    await withPlayerTitleUpdate(player.id, async () => undefined)
  }

  const [assigned] = await db.select({ count: count() }).from(playerTitleToUser).where(isNotNull(playerTitleToUser.userId))
  console.info(`Recalculated titles for ${players.length} players. ${assigned?.count ?? 0} players have a title.`)
} finally {
  await db.$client.end()
}
