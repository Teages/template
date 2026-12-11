import { initAuth } from '../server/utils/auth'

/**
 * Better Auth CLI entry (`pnpm auth:generate`). Kept separate from
 * `server/utils/auth.ts` so the production Worker bundle never evaluates
 * `initAuth({})` at module load time.
 */
export const auth = initAuth({} as never, { skipSecretCheck: true })
