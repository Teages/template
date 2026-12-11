/// <reference types="vite/client" />
interface ImportMeta {
  hot?: { data: Record<string, unknown> } | undefined
}

type D1Database = import('@cloudflare/workers-types').D1Database
type D1PreparedStatement = import('@cloudflare/workers-types').D1PreparedStatement

declare module 'cloudflare:workers' {
  export const env: Cloudflare.Env
}
