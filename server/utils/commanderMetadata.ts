import { eq } from 'drizzle-orm'
import { db } from '../database'
import { commanders } from '../database/schema/commander'
import { getCommanderRank } from './edhrec'

export async function updateCommanderMetadata(
  commander: typeof commanders.$inferSelect,
  ranks: ReadonlyMap<string, number> | null,
  originalPrintingFlag: boolean | undefined
) {
  const rank = ranks ? getCommanderRank(ranks, commander.name) : undefined
  const edhrecRank = rank === commander.edhrecRank ? undefined : rank
  const isUniversesBeyond = commander.isUniversesBeyond === null ? originalPrintingFlag : undefined
  if (edhrecRank === undefined && isUniversesBeyond === undefined) return false

  await db.update(commanders)
    .set({ edhrecRank, isUniversesBeyond, updatedAt: new Date() })
    .where(eq(commanders.id, commander.id))
  return true
}
