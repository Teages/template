/// <reference types="@nuxt/nitro-server" />

import type { RequestListener } from 'node:http'
import { readFile, writeFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import { resolve } from 'node:path'
import { exit } from 'node:process'
import { fileURLToPath } from 'node:url'
import { buildNuxt, loadNuxt } from 'nuxt/kit'

const rootDir = fileURLToPath(new URL('..', import.meta.url))

async function updateFile(filePath: string, content: string): Promise<boolean> {
  const resolvedPath = resolve(rootDir, 'shared', filePath)
  const existing = await readFile(resolvedPath, 'utf-8').catch(() => null)
  if (existing !== content) {
    await writeFile(resolvedPath, content)
    return true
  }
  return false
}

/**
 * Regenerates `shared/schema.graphql` and `shared/gazania.ts` by booting the
 * app in dev mode with a script-only endpoint that runs `generateSchemaFile()`
 * inside the Nitro environment, then writing the outputs from Node.
 */
async function main() {
  const nuxt = await loadNuxt({
    cwd: rootDir,
    dev: true,
    ready: false,
    overrides: {
      // keep the output clean; boot failures surface as thrown errors
      logLevel: 'silent',
      devtools: false,
      nitro: {
        handlers: [
          {
            route: '/_schema-update',
            handler: fileURLToPath(new URL('./schema-update-handler.ts', import.meta.url)),
          },
        ],
      },
      vite: {
        server: { hmr: false },
        define: { 'import.meta.env.UPDATE_SCHEMA': true },
      },
    },
  })

  // Minimal `nuxt dev` equivalent
  let handler: RequestListener | undefined
  const httpServer = createServer((req, res) => {
    if (handler) {
      handler(req, res)
    }
    else {
      res.writeHead(503).end()
    }
  })
  await new Promise<void>(resolveListen => httpServer.listen(0, '127.0.0.1', resolveListen))
  const { port } = httpServer.address() as { port: number }

  let error: Error | undefined
  try {
    await nuxt.ready()
    await nuxt.hooks.callHook('listen', httpServer, { url: `http://127.0.0.1:${port}/`, server: httpServer })
    await buildNuxt(nuxt)

    handler = (nuxt.server as { handler: RequestListener } | undefined)?.handler
    if (!handler) {
      throw new Error('Nuxt dev build finished without a server handler')
    }

    const res = await fetch(`http://127.0.0.1:${port}/_schema-update`, {
      signal: AbortSignal.timeout(30_000),
    })
    if (res.status !== 200) {
      throw new Error(`Schema update request failed with status ${res.status}`)
    }

    const { sdl, type } = await res.json() as { sdl: string, type: string }
    await updateFile('schema.graphql', sdl)
    await updateFile('gazania.ts', type)
  }
  catch (err) {
    error = err as Error
  }
  finally {
    await nuxt.close()
    httpServer.closeAllConnections()
    await new Promise<void>((resolveClose, reject) => {
      httpServer.close(closeError => (closeError
        ? reject(closeError)
        : resolveClose()))
    })
  }

  if (error) {
    throw new Error(`Failed to update GraphQL schema`, { cause: error })
  }
}

main()
  .then(() => {
    exit(0)
  })
  .catch((err) => {
    console.error(err)
    exit(1)
  })
