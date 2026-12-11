/// <reference types="@nuxt/nitro-server" />

import { createServer } from 'node:http'
import { fileURLToPath } from 'node:url'
import { chromium } from '@playwright/test'
import { buildNuxt, loadNuxt } from 'nuxt/kit'
import { E2E_BASE_URL, E2E_BROWSER_WS } from './constants'

const rootDir = fileURLToPath(new URL('../..', import.meta.url))
const port = Number(new URL(E2E_BASE_URL).port)
const hostname = new URL(E2E_BASE_URL).hostname

/** `nuxt.server` in dev: untyped on the schema, so narrowed here. */
interface NuxtDevServer {
  handler?: (req: import('node:http').IncomingMessage, res: import('node:http').ServerResponse) => unknown
}

/**
 * Boots the shared e2e infrastructure once per run:
 * - the app in-process via `loadNuxt` — same dev pipeline as `pnpm dev`
 *   (modules, Nitro's native Miniflare runner with local D1 from `wrangler.jsonc`)
 *   served on E2E_BASE_URL, reusing an already-running server when present;
 * - a shared chromium `launchServer` on E2E_BROWSER_WS so every worker
 *   connects to one browser instead of launching its own.
 */
export default async function () {
  const devServer = await startDevServer()

  const browserServer = await chromium.launchServer({
    headless: true,
    port: Number(new URL(E2E_BROWSER_WS).port),
    wsPath: new URL(E2E_BROWSER_WS).pathname.slice(1),
  })

  return async () => {
    await browserServer.close()
    await devServer.close()
  }
}

/**
 * Minimal `nuxt dev` equivalent (mirrors @nuxt/cli's NuxtDevServer without
 * its restart/config-watching machinery): load with `ready: false`, bind the
 * HTTP listener, call `ready()`, fire the `listen` hook so builders can
 * attach to our server, then `buildNuxt()` and serve `nuxt.server.handler`.
 */
async function startDevServer(): Promise<{ close: () => Promise<void> }> {
  if (await isServing()) {
    // someone else is already serving (e.g. a running `pnpm dev`) — use it
    return {
      close: async () => {},
    }
  }

  const nuxt = await loadNuxt({
    cwd: rootDir,
    dev: true,
    ready: false,
    overrides: {
      // keep the vitest output clean; boot failures surface as thrown errors
      logLevel: 'silent',
      devtools: false,
      vite: {
        define: {
          // Forward test mode into the isolated Miniflare worker so Yoga
          // exercises the production persisted-operations allowlist.
          'import.meta.env.TEST': true,
        },
      },
      nitro: {
        handlers: [
          {
            route: '/_test/db',
            handler: fileURLToPath(new URL('./utils/db/handler.ts', import.meta.url)),
          },
        ],
      },
    },
  })

  let handler: NuxtDevServer['handler']
  const httpServer = createServer((req, res) => {
    if (handler) {
      handler(req, res)
    }
    else {
      res.writeHead(503).end()
    }
  })
  httpServer.on('upgrade', (req, socket) => socket.end())
  await new Promise<void>(resolve => httpServer.listen(port, hostname, resolve))

  await nuxt.ready()
  await nuxt.hooks.callHook('listen', httpServer, { url: `${E2E_BASE_URL}/`, server: httpServer })
  await buildNuxt(nuxt)

  handler = (nuxt.server as NuxtDevServer | undefined)?.handler
  if (!handler) {
    await nuxt.close()
    throw new Error('Nuxt dev build finished without a server handler')
  }

  // Warm up the Miniflare worker (D1 migrations + SSR bundle) before parallel
  // Playwright workers hit the server concurrently.
  for (const path of ['/api/health', '/sign-in']) {
    const res = await fetch(`${E2E_BASE_URL}${path}`, {
      signal: AbortSignal.timeout(30_000),
    })
    if (!res.ok) {
      await nuxt.close()
      throw new Error(`Dev server warm-up failed for ${path}: ${res.status} ${res.statusText}`)
    }
  }

  return {
    close: async () => {
      await nuxt.close()
      httpServer.closeAllConnections()
      await new Promise<void>((resolve, reject) => {
        httpServer.close(error => (error
          ? reject(error)
          : resolve()))
      })
    },
  }
}

/** Any HTTP response means something is already serving on the e2e port. */
async function isServing() {
  try {
    await fetch(E2E_BASE_URL, {
      signal: AbortSignal.timeout(2_000),
    })
    return true
  }
  catch {
    return false
  }
}
