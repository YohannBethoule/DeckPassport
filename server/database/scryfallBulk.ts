import { createReadStream } from 'node:fs'
import { PassThrough, Readable } from 'node:stream'
import { pipeline } from 'node:stream/promises'
import type { ReadableStream } from 'node:stream/web'
import { createGunzip } from 'node:zlib'
import { JSONParser } from '@streamparser/json-node'
import { normalizeCommanderName } from '../utils/edhrec'
import { isUniversesBeyondPrinting } from '../utils/scryfall'

interface BulkPrinting {
  name: string
  oracle_id?: string
  flavor_name?: string
  layout?: string
  all_parts?: { component: string, name: string }[]
  released_at: string
  promo_types?: string[]
}

async function openDefaultCards(file?: string) {
  if (file) return { stream: createReadStream(file), path: file }

  const index = await fetch('https://api.scryfall.com/bulk-data/default_cards', {
    headers: { 'User-Agent': 'DeckPassport/1.0', 'Accept': 'application/json' },
    signal: AbortSignal.timeout(10000)
  })
  if (index.status === 429) {
    throw new Error('Scryfall rate limited the bulk-data index. Pass a downloaded Default Cards file to the backfill command.')
  }
  if (!index.ok) throw new Error(`Scryfall bulk-data index returned ${index.status}`)

  const { jsonl_download_uri, download_uri } = await index.json() as {
    jsonl_download_uri?: string
    download_uri?: string
  }
  const url = URL.parse(jsonl_download_uri ?? download_uri ?? '')
  if (url?.protocol !== 'https:') throw new Error('Scryfall bulk-data index did not provide an HTTPS download URL')

  const download = await fetch(url, { signal: AbortSignal.timeout(5 * 60 * 1000) })
  if (!download.ok || !download.body) throw new Error(`Scryfall bulk download returned ${download.status}`)
  return { stream: Readable.fromWeb(download.body as ReadableStream<Uint8Array>), path: url.pathname }
}

export async function getBulkOriginalPrintingFlags(names: string[], file?: string) {
  const requestedNames = new Set(names.map(normalizeCommanderName))
  const canonicalIds = new Map<string, string>()
  const alternateIds = new Map<string, string>()
  const firstPrints = new Map<string, { date: string, isUniversesBeyond: boolean }>()
  const { stream, path } = await openDefaultCards(file)
  const gzip = /\.gz$/i.test(path)
  const jsonl = /\.jsonl(?:\.gz)?$/i.test(path)
  const parser = new JSONParser(jsonl ? { paths: ['$'], separator: '\n' } : { paths: ['$.*'], keepStack: false })

  await pipeline(
    stream,
    gzip ? createGunzip() : new PassThrough(),
    parser,
    async (entries: AsyncIterable<{ value: BulkPrinting }>) => {
      for await (const { value: print } of entries) {
        if (!print.oracle_id || !print.released_at || !print.name) continue

        const name = normalizeCommanderName(print.name)
        if (requestedNames.has(name)) canonicalIds.set(name, print.oracle_id)
        // Older deck entries can store a repeated face name or append the meld result.
        const repeatedName = `${name} // ${name}`
        if (requestedNames.has(repeatedName)) alternateIds.set(repeatedName, print.oracle_id)
        if (print.layout === 'meld') {
          const result = print.all_parts?.find(part => part.component === 'meld_result')
          if (result) {
            const meldName = `${name} // ${normalizeCommanderName(result.name)}`
            if (requestedNames.has(meldName)) alternateIds.set(meldName, print.oracle_id)
          }
        }
        if (print.flavor_name) {
          const alternate = normalizeCommanderName(print.flavor_name)
          if (requestedNames.has(alternate)) alternateIds.set(alternate, print.oracle_id)
        }

        const original = firstPrints.get(print.oracle_id)
        if (!original || print.released_at < original.date) {
          firstPrints.set(print.oracle_id, {
            date: print.released_at,
            isUniversesBeyond: isUniversesBeyondPrinting(print)
          })
        }
      }
    }
  )

  const flags = new Map<string, boolean>()
  for (const name of requestedNames) {
    const oracleId = canonicalIds.get(name) ?? alternateIds.get(name)
    const original = oracleId ? firstPrints.get(oracleId) : undefined
    if (original) flags.set(name, original.isUniversesBeyond)
  }
  return flags
}
