import { db } from '../../database'
import { commanders } from '#server/database/schema'
import { asc, eq, ilike } from 'drizzle-orm'

export default defineEventHandler(async (event) => {
  const query = getQuery(event)
  const id = Number(query.id)
  if (Number.isInteger(id) && id > 0 && id <= 2147483647) {
    return db.select({ id: commanders.id, name: commanders.name })
      .from(commanders)
      .where(eq(commanders.id, id))
  }

  const q = (query.q as string || '').trim()

  if (q.length < 2) return []

  return db.select({ id: commanders.id, name: commanders.name })
    .from(commanders)
    .where(ilike(commanders.name, `%${q}%`))
    .orderBy(asc(commanders.name))
    .limit(20)
})
