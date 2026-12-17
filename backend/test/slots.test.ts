import { describe, expect, it } from 'vitest'
import { expectMatchesContract } from './contract.js'
import { consultationType, introType, setupApps } from './helpers.js'

const createApp = setupApps()
const now = () => new Date('2026-12-17T07:00:00+05:00')

describe('GET /api/event-types/{id}/slots', () => {
  it('возвращает слоты окна записи по возрастанию', async () => {
    const app = createApp({ now })
    await app.inject({ method: 'POST', url: '/api/event-types', payload: introType })

    const response = await app.inject({ method: 'GET', url: '/api/event-types/intro/slots' })
    const slots = response.json() as { startAt: string; endAt: string }[]

    expect(response.statusCode).toBe(200)
    expectMatchesContract('get', '/api/event-types/{id}/slots', 200, slots)
    expect(slots).toHaveLength(14 * 18)
    expect(slots[0]).toEqual({ startAt: '2026-12-17T04:00:00.000Z', endAt: '2026-12-17T04:30:00.000Z' })
    expect(slots.at(-1)).toEqual({ startAt: '2026-12-30T12:30:00.000Z', endAt: '2026-12-30T13:00:00.000Z' })
    expect(slots.map((slot) => slot.startAt)).toEqual(slots.map((slot) => slot.startAt).toSorted())
  })

  it('длина слота равна длительности типа встречи', async () => {
    const app = createApp({ now })
    await app.inject({ method: 'POST', url: '/api/event-types', payload: consultationType })

    const response = await app.inject({ method: 'GET', url: '/api/event-types/consultation/slots' })
    const slots = response.json() as { startAt: string; endAt: string }[]

    expect(slots[0]).toEqual({ startAt: '2026-12-17T04:00:00.000Z', endAt: '2026-12-17T05:00:00.000Z' })
    expect(slots).toHaveLength(14 * 17)
  })

  it('не возвращает слоты, время начала которых уже наступило', async () => {
    const app = createApp({ now: () => new Date('2026-12-17T12:00:00+05:00') })
    await app.inject({ method: 'POST', url: '/api/event-types', payload: introType })

    const response = await app.inject({ method: 'GET', url: '/api/event-types/intro/slots' })

    expect(response.json()[0].startAt).toBe('2026-12-17T07:30:00.000Z')
  })

  it('отвечает 404 для неизвестного типа встречи', async () => {
    const response = await createApp({ now }).inject({ method: 'GET', url: '/api/event-types/unknown/slots' })

    expect(response.statusCode).toBe(404)
    expect(response.json()).toMatchObject({ code: 'event_type_not_found' })
    expectMatchesContract('get', '/api/event-types/{id}/slots', 404, response.json())
  })
})
