import { getCommanderRank } from './edhrec'
import type { PlayerTitleSlug } from './playerTitle'

interface TitleCommander {
  name: string
  colors: string[]
  edhrecRank: number | null
  isUniversesBeyond: boolean | null
}

interface TitleDeck {
  bracketId: number
  commander: TitleCommander
  partnerCommander: TitleCommander | null
  background: { colors: string[] } | null
}

const colorTitles = new Map<string, PlayerTitleSlug>([
  ['U', 'blue'],
  ['G', 'green'],
  ['W', 'white'],
  ['B', 'black'],
  ['R', 'red']
])

export function determinePlayerTitle(
  slugsInPriorityOrder: readonly PlayerTitleSlug[],
  decks: TitleDeck[],
  ranks: ReadonlyMap<string, number> | null
) {
  const counts = new Map(slugsInPriorityOrder.map(slug => [slug, 0]))
  function increment(slug: PlayerTitleSlug) {
    const count = counts.get(slug)
    if (count !== undefined) counts.set(slug, count + 1)
  }

  for (const { bracketId, commander, partnerCommander, background } of decks) {
    const colors = new Set([...commander.colors, ...(partnerCommander?.colors ?? []), ...(background?.colors ?? [])])
    colors.delete('C')
    if (colors.size === 1) increment('mono-colored')
    for (const [color, slug] of colorTitles) {
      if (colors.has(color)) increment(slug)
    }
    if (bracketId === 5 || bracketId === 6) increment('competitive')

    if (ranks) {
      const rank = getCommanderRank(ranks, commander.name, partnerCommander?.name)
      increment(rank === null ? 'not-top-100' : 'top-100')
    } else if (!partnerCommander && commander.edhrecRank !== null) {
      increment('top-100')
    }

    const origin = commander.isUniversesBeyond
    if (origin !== null && (!partnerCommander || partnerCommander.isUniversesBeyond === origin)) {
      increment(origin ? 'ub' : 'not-ub')
    }
  }

  let winner: PlayerTitleSlug | null = null
  let highestCount = 0
  for (const [slug, count] of counts) {
    if (count > highestCount) {
      winner = slug
      highestCount = count
    }
  }
  return winner
}
