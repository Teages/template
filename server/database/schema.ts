import { sql } from 'drizzle-orm'
import { index, integer, sqliteTable, text } from 'drizzle-orm/sqlite-core'
import { users } from './auth'

export { accounts, sessions, users, verifications } from './auth'

/**
 * SQLite stores timestamps as milliseconds since the Unix epoch
 * (`mode: 'timestamp_ms'` keeps them `Date` on the TypeScript side), matching
 * the GraphQL Date scalar.
 */
function timestampMs(name: string) {
  return integer(name, { mode: 'timestamp_ms' })
    .notNull()
    .default(sql`(cast(unixepoch('subsecond') * 1000 as integer))`)
}

export const todos = sqliteTable(
  'todos',
  {
    id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    title: text('title').notNull(),
    completed: integer('completed', { mode: 'boolean' }).notNull().default(false),
    createdAt: timestampMs('created_at'),
    updatedAt: timestampMs('updated_at'),
  },
  table => [
    index('todos_userId_idx').on(table.userId),
  ],
)
