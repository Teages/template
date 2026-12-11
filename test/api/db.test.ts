import { eq, sql } from 'drizzle-orm'
import { describe, expect, it } from 'vitest'
import { useDrizzle } from '#server/utils/db'
import { createTestUser } from './utils/auth'

describe('direct db access in the nitro environment', () => {
  it('executes raw sql via useDrizzle()', async () => {
    const { db } = useDrizzle()
    const rows = await db.all<{ one: number }>(sql`select 1 as one`)
    expect(rows).toEqual([
      { one: 1 },
    ])
  })

  it('runs a batch natively via D1 db.batch()', async () => {
    const user = await createTestUser()
    const { db, schema } = useDrizzle()

    const [first, second] = await db.batch([
      db.insert(schema.todos)
        .values({ userId: user.userId, title: 'batch one' })
        .returning(),
      db.insert(schema.todos)
        .values({ userId: user.userId, title: 'batch two' })
        .returning(),
    ])

    expect(first?.[0]).toMatchObject({ title: 'batch one', completed: false })
    expect(second?.[0]).toMatchObject({ title: 'batch two', completed: false })

    const rows = await db.select().from(schema.todos).where(eq(schema.todos.userId, user.userId))
    expect(rows).toHaveLength(2)
  })

  it('rolls the whole batch back when a statement fails', async () => {
    const user = await createTestUser()
    const { db, schema } = useDrizzle()
    const duplicateId = crypto.randomUUID()

    await expect(db.batch([
      db.insert(schema.todos)
        .values({ id: duplicateId, userId: user.userId, title: 'first' }),
      db.insert(schema.todos)
        .values({ id: duplicateId, userId: user.userId, title: 'duplicate id' }),
    ])).rejects.toThrow()

    const rows = await db.select().from(schema.todos).where(eq(schema.todos.userId, user.userId))
    expect(rows).toHaveLength(0)

    const [afterRollback] = await db.batch([
      db.insert(schema.todos)
        .values({ userId: user.userId, title: 'after rollback' })
        .returning(),
    ])
    expect(afterRollback?.[0]).toMatchObject({ title: 'after rollback' })
  })

  it('runs concurrently started batches cleanly', async () => {
    const user = await createTestUser()
    const { db, schema } = useDrizzle()

    const [[firstRows], [secondRows]] = await Promise.all([
      db.batch([
        db.insert(schema.todos)
          .values({ userId: user.userId, title: 'concurrent one' })
          .returning(),
      ]),
      db.batch([
        db.insert(schema.todos)
          .values({ userId: user.userId, title: 'concurrent two' })
          .returning(),
      ]),
    ])

    expect(firstRows?.[0]).toMatchObject({ title: 'concurrent one' })
    expect(secondRows?.[0]).toMatchObject({ title: 'concurrent two' })

    const rows = await db.select().from(schema.todos).where(eq(schema.todos.userId, user.userId))
    expect(rows).toHaveLength(2)
  })
})
