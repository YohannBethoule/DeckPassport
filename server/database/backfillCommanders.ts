import 'dotenv/config'
import { db } from './index'
import { updateCommanderMetadata } from '../utils/commanderMetadata'
import { getEdhrecCommanderRanks, normalizeCommanderName } from '../utils/edhrec'
import { commanders } from './schema/commander'
import { getBulkOriginalPrintingFlags } from './scryfallBulk'

const databaseUrl = process.env.DATABASE_URL
if (!databaseUrl) throw new Error('DATABASE_URL is required')

try {
  const existingCommanders = await db.select().from(commanders)
  const ranks = await getEdhrecCommanderRanks()
  const unclassifiedNames = existingCommanders.filter(commander => commander.isUniversesBeyond === null).map(commander => commander.name)
  let printingFlags = new Map<string, boolean>()
  if (unclassifiedNames.length) {
    try {
      const file = process.argv[2]
      console.info(file ? 'Reading Scryfall Default Cards' : 'Downloading Scryfall Default Cards')
      printingFlags = await getBulkOriginalPrintingFlags(unclassifiedNames, file)
    } catch (error) {
      console.warn('Could not load Scryfall original-printing data', error)
    }
  }

  let updated = 0
  let unclassified = 0

  for (const commander of existingCommanders) {
    const flag = printingFlags.get(normalizeCommanderName(commander.name))
    if (await updateCommanderMetadata(commander, ranks, flag)) updated++
    if (commander.isUniversesBeyond === null && flag === undefined) unclassified++
  }

  console.info(`Updated ${updated} of ${existingCommanders.length} commanders`)
  if (!ranks) console.warn('EDHREC ranks could not be refreshed at the start of the backfill')
  if (unclassified) console.warn(`${unclassified} commanders still need an original-printing classification`)
  if (!ranks || unclassified) process.exitCode = 1
} finally {
  await db.$client.end()
}
