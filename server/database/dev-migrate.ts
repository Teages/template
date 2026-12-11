import type { D1Database, D1PreparedStatement } from '@cloudflare/workers-types'
import { resolveD1Binding } from '#server/utils/db'

const migrationFiles = import.meta.glob<string>('./migrations/*/migration.sql', {
  query: '?raw',
  import: 'default',
  eager: true,
})

const MIGRATIONS_TABLE = '__drizzle_migrations'

function parseMigrationEntries() {
  return Object.entries(migrationFiles)
    .map(([filePath, sqlText]) => {
      const segments = filePath.split('/')
      const name = segments.at(-2) ?? ''
      return { name, sqlText }
    })
    .filter(entry => entry.name.length > 0)
    .sort((a, b) => a.name.localeCompare(b.name))
}

function formatToMillis(dateStr: string): number {
  const year = Number.parseInt(dateStr.slice(0, 4), 10)
  const month = Number.parseInt(dateStr.slice(4, 6), 10) - 1
  const day = Number.parseInt(dateStr.slice(6, 8), 10)
  const hour = Number.parseInt(dateStr.slice(8, 10), 10)
  const minute = Number.parseInt(dateStr.slice(10, 12), 10)
  const second = Number.parseInt(dateStr.slice(12, 14), 10)
  return Date.UTC(year, month, day, hour, minute, second)
}

async function sha256Hex(content: string): Promise<string> {
  const bytes = new TextEncoder().encode(content)
  const digest = await crypto.subtle.digest('SHA-256', bytes)
  return Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, '0')).join('')
}

async function readAppliedMigrations(d1: D1Database): Promise<Set<string>> {
  const { results } = await d1
    .prepare(`SELECT name FROM "${MIGRATIONS_TABLE}"`)
    .all<{ name: string | null }>()
  return new Set(results.map(row => row.name).filter((name): name is string => name !== null))
}

/**
 * Applies pending Drizzle SQL migrations to the local Miniflare D1 database.
 * Uses the same `__drizzle_migrations` table format as `drizzle-orm/d1/migrator`
 * and `drizzle-kit migrate`.
 */
export async function applyDevMigrations(): Promise<boolean> {
  const d1 = resolveD1Binding()
  if (!d1)
    return false

  await d1.prepare(`
    CREATE TABLE IF NOT EXISTS "${MIGRATIONS_TABLE}" (
      id INTEGER PRIMARY KEY,
      hash text NOT NULL,
      created_at numeric,
      name text,
      applied_at TEXT
    )
  `).run()

  const entries = parseMigrationEntries()
  const applied = await readAppliedMigrations(d1)
  const pending = entries.filter(entry => !applied.has(entry.name))
  if (pending.length === 0)
    return true

  const statements: D1PreparedStatement[] = []
  for (const { name, sqlText } of pending) {
    const hash = await sha256Hex(sqlText)
    const folderMillis = formatToMillis(name.slice(0, 14))
    const chunks = sqlText
      .split('--> statement-breakpoint')
      .map(chunk => chunk.trim())
      .filter(Boolean)

    for (const chunk of chunks) {
      statements.push(d1.prepare(chunk))
    }

    statements.push(
      d1
        .prepare(`INSERT INTO "${MIGRATIONS_TABLE}" ("hash", "created_at", "name", "applied_at") VALUES (?, ?, ?, ?)`)
        .bind(hash, folderMillis, name, new Date().toISOString()),
    )
  }

  if (statements.length > 0) {
    try {
      await d1.batch(statements)
    }
    catch (error) {
      // Cold-start requests cannot share an in-flight I/O promise across
      // workerd request contexts, so two concurrent first requests may race.
      // If the peer request already applied every pending migration, treat
      // the conflict as resolved.
      const appliedAfter = await readAppliedMigrations(d1)
      if (pending.every(entry => appliedAfter.has(entry.name))) {
        return true
      }
      throw error
    }
  }

  return true
}
