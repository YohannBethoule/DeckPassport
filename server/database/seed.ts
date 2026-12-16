import 'dotenv/config'
import { neon } from '@neondatabase/serverless'
import { sql } from 'drizzle-orm'
import { drizzle } from 'drizzle-orm/neon-http'
import { archetypes } from './schema/archetype'
import { brackets } from './schema/bracket'
import { playerTitles } from './schema/player'
import type { PlayerTitleSlug } from '../utils/playerTitle'

const client = neon(process.env.DATABASE_URL!)
const db = drizzle({ client })

const bracketData = [
  { id: 1, name: 'Exhibition', description: 'Decks built around a theme or gimmick rather than winning. Players expect to play at least 9 turns.' },
  { id: 2, name: 'Battlecruiser', description: 'Casual decks focused on creativity and entertainment. Players expect to play at least 8 turns.' },
  { id: 3, name: 'Clash', description: 'Focused decks with strong synergies and good card quality. Players expect to play at least 7 turns.' },
  { id: 4, name: 'High-Power', description: 'Highly tuned decks with powerful combos and efficient win conditions.  Players expect to play at least 5 turns.' },
  { id: 5, name: 'Unlimited', description: 'No deck restriction. Games could end on any turn.' },
  { id: 6, name: 'cEDH', description: 'Competitive decks built to win as fast and consistently as possible in the competitive metagame.' }
]

const archetypeData = [
  { id: 1, name: 'Aggro', description: 'Aims to win quickly through aggressive creature-based attacks and direct damage.' },
  { id: 2, name: 'Aristocrats', description: 'Generates value by repeatedly sacrificing and recurring creatures for incremental advantage.' },
  { id: 3, name: 'Burn', description: 'Wins through direct damage spells targeting opponents and their life totals.' },
  { id: 4, name: 'Combo', description: 'Seeks to assemble specific card combinations that win the game or generate overwhelming advantage.' },
  { id: 5, name: 'Control', description: 'Focuses on answering threats with removal and counterspells, winning in the late game.' },
  { id: 6, name: 'Group Hug', description: 'Provides resources and benefits to all players, using politics and goodwill to survive.' },
  { id: 7, name: 'Group Slug', description: 'Punishes all players for taking game actions, draining life totals symmetrically.' },
  { id: 8, name: 'Infect', description: 'Wins by dealing poison counters to opponents through creatures with infect or proliferate effects.' },
  { id: 9, name: 'Landfall', description: 'Leverages land drops to trigger powerful abilities and generate incremental value.' },
  { id: 10, name: 'Mill', description: 'Wins by depleting opponents\' libraries rather than reducing their life totals.' },
  { id: 11, name: 'Midrange', description: 'Plays efficient threats and removal to grind out value and dominate the mid-game.' },
  { id: 12, name: 'Pillowfort', description: 'Builds a defensive fortress of enchantments and artifacts to deter attacks.' },
  { id: 13, name: 'Ramp', description: 'Accelerates mana production to deploy large threats and powerful spells ahead of curve.' },
  { id: 14, name: 'Reanimator', description: 'Fills the graveyard with powerful creatures and brings them back to the battlefield cheaply.' },
  { id: 15, name: 'Spellslinger', description: 'Casts a high volume of instants and sorceries, often copying or recurring them for value.' },
  { id: 16, name: 'Stax', description: 'Restricts opponents\' resources and actions through taxing effects and lock pieces.' },
  { id: 17, name: 'Stompy', description: 'Deploys large, efficient creatures to overwhelm opponents through raw power.' },
  { id: 18, name: 'Storm', description: 'Chains together many cheap spells in a single turn to fuel a storm-count win condition.' },
  { id: 19, name: 'Tokens', description: 'Creates a wide board of creature tokens, then buffs them with anthems and overrun effects.' },
  { id: 20, name: 'Toolbox', description: 'Runs a suite of silver-bullet answers, using tutors and recursion to find the right tool.' },
  { id: 21, name: 'Tribal', description: 'Built around a specific creature type, leveraging lords and tribal synergies.' },
  { id: 22, name: 'Voltron', description: 'Focuses on suiting up a single creature with equipment and auras to deal commander damage.' },
  { id: 23, name: 'Wheels', description: 'Forces all players to discard and draw new hands, exploiting discard triggers and asymmetry.' },
  { id: 24, name: 'Chaos', description: 'Introduces randomness and unpredictability to disrupt normal game plans.' },
  { id: 25, name: 'Enchantress', description: 'Draws cards and generates value from casting enchantments, building an enchantment-heavy board.' },
  { id: 26, name: 'Superfriends', description: 'Deploys multiple planeswalkers and protects them to leverage their loyalty abilities.' },
  { id: 27, name: 'Blink', description: 'Repeatedly exiles and returns creatures to the battlefield to reuse enter-the-battlefield effects.' },
  { id: 28, name: 'Clone', description: 'Copies opponents\' and own powerful creatures and permanents to multiply threats.' },
  { id: 29, name: 'Theft', description: 'Steals opponents\' permanents and spells, turning their resources against them.' },
  { id: 30, name: 'Lifegain', description: 'Gains large amounts of life and converts that life total into win conditions and card advantage.' },
  { id: 31, name: '+1/+1', description: 'Put a ton of +1/+1 counters of your creatures.' },
  { id: 32, name: 'Goad', description: 'Force your opponents to fight amongst themselves.' },
  { id: 33, name: 'Aikido', description: 'Turns opponents\' aggression and spells against them using redirection, copying, and punishment effects.' },
  { id: 34, name: 'Treasure', description: 'Generates and exploits Treasure tokens for mana acceleration and value payoffs.' },
  { id: 35, name: 'Equipment', description: 'Equips creatures with powerful artifacts to gain consistent advantages and dominate combat.' },
  { id: 36, name: 'Vehicles', description: 'Crews artifact Vehicles to field powerful threats that dodge sorcery-speed removal.' },
  { id: 37, name: '-1/-1', description: 'Distributes -1/-1 counters to weaken and destroy creatures while triggering synergistic payoffs.' },
  { id: 38, name: 'Energy', description: 'Accumulates energy counters and spends them on powerful abilities and win conditions.' },
  { id: 39, name: 'Land Destruction', description: 'Denies opponents mana by destroying or bouncing their lands to cripple their game plan.' },
  { id: 40, name: 'Mutate', description: 'Stacks Mutate creatures onto a host to build monstrous threats with layered abilities.' },
  { id: 41, name: 'Zoo', description: 'Runs a wide variety of large, efficient creatures across multiple creature types for raw board presence.' }
]

const playerTitlesData: (typeof playerTitles.$inferInsert & { slug: PlayerTitleSlug })[] = [
  { id: 1, title: 'The Monomaniac', label: 'You mostly play mono-colored decks. Managing more than one color in your mana-base is too hard for you?', slug: 'mono-colored' },
  { id: 2, title: 'The Counterspell Player', label: 'Most of your decks have blue. Nobody likes you.', slug: 'blue' },
  { id: 3, title: 'The Ramp Player', label: 'Most of your decks have green. You like those lands, don\'t you?', slug: 'green' },
  { id: 4, title: 'The White Knight', label: 'Most of your decks have white. You see yourself as the good guy, right?', slug: 'white' },
  { id: 5, title: 'The Emo', label: 'Most of your decks have black. I bet you still listen to Evanescence.', slug: 'black' },
  { id: 6, title: 'The Aggressive One', label: 'Most of your decks have red. You probably punch the blue player when he plays a counterspell.', slug: 'red' },
  { id: 7, title: 'The Competitor', label: 'You mostly play unlimited and competitive decks. So sweaty!', slug: 'competitive' },
  { id: 8, title: 'The Eccentric', label: 'Most of your commanders are not in EDHREC top 100. You think you\'re special, right?', slug: 'not-top-100' },
  { id: 9, title: 'The Conformist', label: 'Most of your commanders are in EDHREC top 100. Daring today, aren\'t we?', slug: 'top-100' },
  { id: 10, title: 'The OG', label: 'Most of your commanders are not from Universe Beyond. You are the kind of player who knows who are Jace and Teferi in the lore.', slug: 'not-ub' },
  { id: 11, title: 'Jace Who?', label: 'Most of your commanders are from Universe Beyond. You probably discovered MTG when a crossover with your favorite franchise came out.', slug: 'ub' }
]

async function seed() {
  console.log('Seeding archetypes...')
  await db.insert(archetypes).values(archetypeData).onConflictDoNothing()
  console.log(`Seeded ${archetypeData.length} archetypes.`)

  console.log('Seeding brackets...')
  await db.insert(brackets).values(bracketData).onConflictDoUpdate({
    target: brackets.id,
    set: {
      name: sql`excluded.name`,
      description: sql`excluded.description`,
      updatedAt: sql`CURRENT_TIMESTAMP`
    },
    setWhere: sql`(${brackets.name}, ${brackets.description}) IS DISTINCT FROM (excluded.name, excluded.description)`
  })
  console.log('Bracket seeding complete.')

  console.log('Seeding player titles...')
  await db.insert(playerTitles).values(playerTitlesData).onConflictDoNothing()
  console.log(`Seeded ${playerTitlesData.length} player titles.`)
}

seed().catch((err) => {
  console.error('Seed failed:', err)
  process.exitCode = 1
})
