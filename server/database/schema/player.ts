import { index, integer, pgTable, serial, text, uniqueIndex } from 'drizzle-orm/pg-core'
import { relations } from 'drizzle-orm'
import { user } from './auth'

export const playerTitles = pgTable('player_titles', {
  id: serial('id').primaryKey(),
  title: text('name').notNull(),
  label: text('label'),
  slug: text('slug')
})

export const playerTitleToUser = pgTable('player_titles_to_user', {
  playerTitleId: integer('player_title_id').notNull().references(() => playerTitles.id, { onDelete: 'cascade' }),
  userId: text('user_id').references(() => user.id)
}, table => [
  index('player_title_to_user_player_title_id_idx').on(table.playerTitleId),
  uniqueIndex('player_title_to_user_player_user_id_idx').on(table.userId)
])

export const playerTitleToUserRelations = relations(playerTitleToUser, ({ one }) => ({
  playerTitle: one(playerTitles, { fields: [playerTitleToUser.playerTitleId], references: [playerTitles.id] }),
  user: one(user, { fields: [playerTitleToUser.userId], references: [user.id] })
}))
