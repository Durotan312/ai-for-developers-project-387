import { describe, expect, it } from 'vitest'
import { expectMatchesContract } from './contract.js'
import { introType, setupApps } from './helpers.js'

const createApp = setupApps()

describe('GET /api/event-types', () => {
  it('возвращает пустой список, пока типов встреч нет', async () => {
    const response = await createApp().inject({ method: 'GET', url: '/api/event-types' })

    expect(response.statusCode).toBe(200)
    expect(response.json()).toEqual([])
    expectMatchesContract('get', '/api/event-types', 200, response.json())
  })

  it('при обычном запуске возвращает два типа встреч по умолчанию', async () => {
    const response = await createApp({ seed: true }).inject({ method: 'GET', url: '/api/event-types' })

    expect(response.statusCode).toBe(200)
    expectMatchesContract('get', '/api/event-types', 200, response.json())
    expect(response.json()).toEqual([
      expect.objectContaining({ id: 'intro', title: 'Знакомство', durationMinutes: 30 }),
      expect.objectContaining({ id: 'consultation', title: 'Консультация', durationMinutes: 60 }),
    ])
  })
})

describe('POST /api/event-types', () => {
  it('создаёт тип встречи и возвращает его', async () => {
    const app = createApp()

    const response = await app.inject({ method: 'POST', url: '/api/event-types', payload: introType })

    expect(response.statusCode).toBe(201)
    expect(response.json()).toEqual(introType)
    expectMatchesContract('post', '/api/event-types', 201, response.json())

    const list = await app.inject({ method: 'GET', url: '/api/event-types' })
    expect(list.json()).toEqual([introType])
  })

  it('отклоняет занятый идентификатор', async () => {
    const app = createApp()
    await app.inject({ method: 'POST', url: '/api/event-types', payload: introType })

    const response = await app.inject({
      method: 'POST',
      url: '/api/event-types',
      payload: { ...introType, title: 'Другое название' },
    })

    expect(response.statusCode).toBe(409)
    expect(response.json()).toMatchObject({ code: 'event_type_exists' })
    expectMatchesContract('post', '/api/event-types', 409, response.json())
  })

  it.each([
    ['идентификатор не по формату', { id: 'Intro!' }, 'id'],
    ['слишком короткий идентификатор', { id: 'ab' }, 'id'],
    ['пустое название', { title: '   ' }, 'title'],
    ['слишком длинное описание', { description: 'я'.repeat(501) }, 'description'],
    ['длительность меньше 15 минут', { durationMinutes: 0 }, 'durationMinutes'],
    ['длительность больше 240 минут', { durationMinutes: 255 }, 'durationMinutes'],
    ['длительность не кратна 15', { durationMinutes: 40 }, 'durationMinutes'],
    ['длительность строкой', { durationMinutes: '30' }, 'durationMinutes'],
  ])('отклоняет данные: %s', async (_name, patch, field) => {
    const response = await createApp().inject({
      method: 'POST',
      url: '/api/event-types',
      payload: { ...introType, ...patch },
    })

    expect(response.statusCode).toBe(400)
    expect(response.json().code).toBe('validation_error')
    expect(response.json().fields).toHaveProperty(field)
    expectMatchesContract('post', '/api/event-types', 400, response.json())
  })

  it('отклоняет тело, которое не является JSON', async () => {
    const response = await createApp().inject({
      method: 'POST',
      url: '/api/event-types',
      headers: { 'content-type': 'application/json' },
      payload: '{не json',
    })

    expect(response.statusCode).toBe(400)
    expectMatchesContract('post', '/api/event-types', 400, response.json())
  })
})

describe('GET /api/event-types/{id}', () => {
  it('возвращает тип встречи', async () => {
    const app = createApp()
    await app.inject({ method: 'POST', url: '/api/event-types', payload: introType })

    const response = await app.inject({ method: 'GET', url: '/api/event-types/intro' })

    expect(response.statusCode).toBe(200)
    expect(response.json()).toEqual(introType)
    expectMatchesContract('get', '/api/event-types/{id}', 200, response.json())
  })

  it('отвечает 404 для неизвестного типа встречи', async () => {
    const response = await createApp().inject({ method: 'GET', url: '/api/event-types/unknown' })

    expect(response.statusCode).toBe(404)
    expect(response.json()).toMatchObject({ code: 'event_type_not_found' })
    expectMatchesContract('get', '/api/event-types/{id}', 404, response.json())
  })
})
