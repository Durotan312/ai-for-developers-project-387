import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { setupApps } from './helpers.js'

const createApp = setupApps()

function createStaticDir() {
  const dir = mkdtempSync(join(tmpdir(), 'call-calendar-static-'))
  writeFileSync(join(dir, 'index.html'), '<!doctype html><title>Запись на звонок</title>')
  writeFileSync(join(dir, 'app.js'), 'console.log("app")')
  return dir
}

describe('сервер отдаёт собранный интерфейс', () => {
  it('отдаёт index.html на главной и файлы сборки', async () => {
    const app = createApp({ staticDir: createStaticDir() })

    const index = await app.inject({ method: 'GET', url: '/' })
    const script = await app.inject({ method: 'GET', url: '/app.js' })

    expect(index.statusCode).toBe(200)
    expect(index.body).toContain('Запись на звонок')
    expect(script.statusCode).toBe(200)
    expect(script.body).toContain('console.log')
  })

  it.each(['/book', '/book/intro', '/owner'])('прямая ссылка %s открывает интерфейс', async (url) => {
    const app = createApp({ staticDir: createStaticDir() })

    const response = await app.inject({ method: 'GET', url })

    expect(response.statusCode).toBe(200)
    expect(response.headers['content-type']).toContain('text/html')
    expect(response.body).toContain('Запись на звонок')
  })

  it('не перехватывает пути API', async () => {
    const app = createApp({ staticDir: createStaticDir() })

    const health = await app.inject({ method: 'GET', url: '/api/health' })
    const unknown = await app.inject({ method: 'GET', url: '/api/unknown' })

    expect(health.json()).toEqual({ status: 'ok' })
    expect(unknown.statusCode).toBe(404)
    expect(unknown.json()).toMatchObject({ code: 'not_found' })
  })

  it('без собранного интерфейса отвечает 404 на страницы', async () => {
    const response = await createApp().inject({ method: 'GET', url: '/book' })

    expect(response.statusCode).toBe(404)
  })
})
