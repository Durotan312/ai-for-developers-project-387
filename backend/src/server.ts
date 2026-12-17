import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { buildApp } from './app.js'

const port = Number(process.env.PORT ?? 3000)
const host = process.env.HOST ?? '0.0.0.0'

// Собранный интерфейс лежит в frontend/dist. Если его нет, сервер отдаёт только API.
const defaultStaticDir = fileURLToPath(new URL('../../frontend/dist', import.meta.url))
const staticDir = process.env.STATIC_DIR ?? defaultStaticDir

const app = buildApp({ seed: true, staticDir: existsSync(staticDir) ? staticDir : undefined })

try {
  await app.listen({ port, host })
} catch (error) {
  app.log.error(error)
  process.exit(1)
}
