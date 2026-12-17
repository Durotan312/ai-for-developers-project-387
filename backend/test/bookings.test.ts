import type { FastifyInstance } from 'fastify'
import { beforeEach, describe, expect, it } from 'vitest'
import { expectMatchesContract } from './contract.js'
import { consultationType, introType, setupApps } from './helpers.js'

const createApp = setupApps()
let currentTime = '2026-12-17T07:00:00+05:00'
const now = () => new Date(currentTime)

beforeEach(() => {
  currentTime = '2026-12-17T07:00:00+05:00'
})

/** Момент по времени владельца (UTC+05:00) в формате API. */
function almaty(date: string, time: string): string {
  return new Date(`${date}T${time}:00+05:00`).toISOString()
}

async function createAppWithTypes() {
  const app = createApp({ now })
  await app.inject({ method: 'POST', url: '/api/event-types', payload: introType })
  await app.inject({ method: 'POST', url: '/api/event-types', payload: consultationType })
  return app
}

function book(app: FastifyInstance, eventTypeId: string, startAt: string, guest = 'Айгерим') {
  return app.inject({
    method: 'POST',
    url: '/api/bookings',
    payload: { eventTypeId, startAt, guestName: guest, guestEmail: 'guest@example.com' },
  })
}

async function freeStarts(app: FastifyInstance, eventTypeId: string): Promise<string[]> {
  const response = await app.inject({ method: 'GET', url: `/api/event-types/${eventTypeId}/slots` })
  return (response.json() as { startAt: string }[]).map((slot) => slot.startAt)
}

describe('POST /api/bookings', () => {
  it('создаёт запись на свободный слот и сам считает её конец', async () => {
    const app = await createAppWithTypes()

    const response = await book(app, 'consultation', almaty('2026-12-17', '10:00'))

    expect(response.statusCode).toBe(201)
    expectMatchesContract('post', '/api/bookings', 201, response.json())
    expect(response.json()).toMatchObject({
      eventTypeId: 'consultation',
      eventTypeTitle: 'Консультация',
      startAt: almaty('2026-12-17', '10:00'),
      endAt: almaty('2026-12-17', '11:00'),
      guestName: 'Айгерим',
      guestEmail: 'guest@example.com',
    })
  })

  it('отклоняет повторную запись на то же время', async () => {
    const app = await createAppWithTypes()
    await book(app, 'intro', almaty('2026-12-17', '10:00'))

    const response = await book(app, 'intro', almaty('2026-12-17', '10:00'), 'Данияр')

    expect(response.statusCode).toBe(409)
    expect(response.json()).toMatchObject({ code: 'slot_taken' })
    expectMatchesContract('post', '/api/bookings', 409, response.json())
  })

  it('отклоняет частичное наложение встречи другого типа и другой длительности', async () => {
    const app = await createAppWithTypes()
    await book(app, 'consultation', almaty('2026-12-17', '10:00'))

    const response = await book(app, 'intro', almaty('2026-12-17', '10:30'), 'Данияр')

    expect(response.statusCode).toBe(409)
    expect(response.json()).toMatchObject({ code: 'slot_taken' })
  })

  it('отклоняет длинную встречу, которая накрывает уже занятое время', async () => {
    const app = await createAppWithTypes()
    await book(app, 'intro', almaty('2026-12-17', '10:30'))

    const response = await book(app, 'consultation', almaty('2026-12-17', '10:00'), 'Данияр')

    expect(response.statusCode).toBe(409)
  })

  it('разрешает встречи встык до и после занятого времени', async () => {
    const app = await createAppWithTypes()
    await book(app, 'consultation', almaty('2026-12-17', '10:00'))

    const after = await book(app, 'intro', almaty('2026-12-17', '11:00'), 'Данияр')
    const before = await book(app, 'intro', almaty('2026-12-17', '09:30'), 'Сауле')

    expect(after.statusCode).toBe(201)
    expect(before.statusCode).toBe(201)
  })

  it('из двух одновременных запросов на одно время проходит ровно один', async () => {
    const app = await createAppWithTypes()

    const responses = await Promise.all([
      book(app, 'intro', almaty('2026-12-17', '10:00'), 'Айгерим'),
      book(app, 'consultation', almaty('2026-12-17', '10:00'), 'Данияр'),
      book(app, 'intro', almaty('2026-12-17', '10:00'), 'Сауле'),
    ])

    expect(responses.map((response) => response.statusCode).toSorted()).toEqual([201, 409, 409])
  })

  it.each([
    ['время уже прошло', almaty('2026-12-17', '06:30')],
    ['до начала рабочего дня', almaty('2026-12-18', '08:30')],
    ['не на сетке стартов', almaty('2026-12-17', '10:15')],
    ['встреча закончилась бы после 18:00', almaty('2026-12-17', '17:30')],
    ['день после окна записи', almaty('2026-12-31', '10:00')],
  ])('отклоняет время, которое не является слотом: %s', async (_name, startAt) => {
    const app = await createAppWithTypes()

    const response = await book(app, 'consultation', startAt)

    expect(response.statusCode).toBe(422)
    expect(response.json()).toMatchObject({ code: 'slot_unavailable' })
    expectMatchesContract('post', '/api/bookings', 422, response.json())
  })

  it('отвечает 404 для неизвестного типа встречи', async () => {
    const app = await createAppWithTypes()

    const response = await book(app, 'unknown', almaty('2026-12-17', '10:00'))

    expect(response.statusCode).toBe(404)
    expect(response.json()).toMatchObject({ code: 'event_type_not_found' })
    expectMatchesContract('post', '/api/bookings', 404, response.json())
  })

  it.each([
    ['пустое имя', { guestName: '  ' }, 'guestName'],
    ['слишком длинное имя', { guestName: 'я'.repeat(101) }, 'guestName'],
    ['email без домена', { guestEmail: 'guest@' }, 'guestEmail'],
    ['нет email', { guestEmail: undefined }, 'guestEmail'],
    ['время не в формате ISO', { startAt: '17.12.2026 10:00' }, 'startAt'],
    ['время без часового пояса', { startAt: '2026-12-17T10:00:00' }, 'startAt'],
    ['нет типа встречи', { eventTypeId: undefined }, 'eventTypeId'],
  ])('отклоняет данные: %s', async (_name, patch, field) => {
    const app = await createAppWithTypes()

    const response = await app.inject({
      method: 'POST',
      url: '/api/bookings',
      payload: {
        eventTypeId: 'intro',
        startAt: almaty('2026-12-17', '10:00'),
        guestName: 'Айгерим',
        guestEmail: 'guest@example.com',
        ...patch,
      },
    })

    expect(response.statusCode).toBe(400)
    expect(response.json().code).toBe('validation_error')
    expect(response.json().fields).toHaveProperty(field)
    expectMatchesContract('post', '/api/bookings', 400, response.json())
  })
})

describe('занятое время в списке слотов', () => {
  it('занятый слот не предлагается как свободный', async () => {
    const app = await createAppWithTypes()
    expect(await freeStarts(app, 'intro')).toContain(almaty('2026-12-17', '10:00'))

    await book(app, 'intro', almaty('2026-12-17', '10:00'))

    expect(await freeStarts(app, 'intro')).not.toContain(almaty('2026-12-17', '10:00'))
    expect(await freeStarts(app, 'intro')).toContain(almaty('2026-12-17', '10:30'))
  })

  it('запись одного типа убирает пересекающиеся слоты другого типа', async () => {
    const app = await createAppWithTypes()

    await book(app, 'consultation', almaty('2026-12-17', '10:00'))

    const introStarts = await freeStarts(app, 'intro')
    expect(introStarts).toContain(almaty('2026-12-17', '09:30'))
    expect(introStarts).not.toContain(almaty('2026-12-17', '10:00'))
    expect(introStarts).not.toContain(almaty('2026-12-17', '10:30'))
    expect(introStarts).toContain(almaty('2026-12-17', '11:00'))

    const consultationStarts = await freeStarts(app, 'consultation')
    expect(consultationStarts).toContain(almaty('2026-12-17', '09:00'))
    expect(consultationStarts).not.toContain(almaty('2026-12-17', '09:30'))
    expect(consultationStarts).not.toContain(almaty('2026-12-17', '10:30'))
    expect(consultationStarts).toContain(almaty('2026-12-17', '11:00'))
  })
})

describe('GET /api/bookings', () => {
  it('возвращает пустой список, пока записей нет', async () => {
    const app = await createAppWithTypes()

    const response = await app.inject({ method: 'GET', url: '/api/bookings' })

    expect(response.statusCode).toBe(200)
    expect(response.json()).toEqual([])
    expectMatchesContract('get', '/api/bookings', 200, response.json())
  })

  it('возвращает записи всех типов по возрастанию времени начала', async () => {
    const app = await createAppWithTypes()
    await book(app, 'consultation', almaty('2026-12-18', '15:00'), 'Данияр')
    await book(app, 'intro', almaty('2026-12-17', '10:00'), 'Айгерим')
    await book(app, 'intro', almaty('2026-12-18', '09:00'), 'Сауле')

    const response = await app.inject({ method: 'GET', url: '/api/bookings' })
    const bookings = response.json() as { guestName: string; eventTypeTitle: string; startAt: string }[]

    expect(response.statusCode).toBe(200)
    expectMatchesContract('get', '/api/bookings', 200, bookings)
    expect(bookings.map((booking) => booking.guestName)).toEqual(['Айгерим', 'Сауле', 'Данияр'])
    expect(bookings.map((booking) => booking.eventTypeTitle)).toEqual(['Знакомство', 'Знакомство', 'Консультация'])
  })

  it('не возвращает закончившиеся записи, но показывает ту, что идёт сейчас', async () => {
    const app = await createAppWithTypes()
    await book(app, 'intro', almaty('2026-12-17', '10:00'), 'Айгерим')
    await book(app, 'consultation', almaty('2026-12-17', '11:00'), 'Данияр')

    currentTime = '2026-12-17T11:30:00+05:00'
    const response = await app.inject({ method: 'GET', url: '/api/bookings' })

    expect((response.json() as { guestName: string }[]).map((booking) => booking.guestName)).toEqual(['Данияр'])
  })
})

describe('тема разговора', () => {
  const startAt = almaty('2026-12-17', '10:00')

  function bookWithTopic(app: FastifyInstance, topic: unknown, at = startAt) {
    return app.inject({
      method: 'POST',
      url: '/api/bookings',
      payload: { eventTypeId: 'intro', startAt: at, guestName: 'Айгерим', guestEmail: 'guest@example.com', topic },
    })
  }

  it('сохраняет тему и возвращает её в ответе и в списке записей', async () => {
    const app = await createAppWithTypes()

    const response = await bookWithTopic(app, 'Обсудить найм')

    expect(response.statusCode).toBe(201)
    expectMatchesContract('post', '/api/bookings', 201, response.json())
    expect(response.json()).toMatchObject({ topic: 'Обсудить найм' })
    const list = await app.inject({ method: 'GET', url: '/api/bookings' })
    expectMatchesContract('get', '/api/bookings', 200, list.json())
    expect(list.json()).toMatchObject([{ topic: 'Обсудить найм' }])
  })

  it('возвращает переносы строк внутри темы без изменений', async () => {
    const app = await createAppWithTypes()

    const response = await bookWithTopic(app, 'Первая строка\n\nВторая строка')

    expect(response.statusCode).toBe(201)
    expect(response.json().topic).toBe('Первая строка\n\nВторая строка')
  })

  it('обрезает пробелы по краям', async () => {
    const app = await createAppWithTypes()

    const response = await bookWithTopic(app, '  текст \n')

    expect(response.json().topic).toBe('текст')
  })

  it('принимает тему ровно из 500 символов, в том числе с пробелами по краям', async () => {
    const app = await createAppWithTypes()

    const exact = await bookWithTopic(app, 'я'.repeat(500))
    const padded = await bookWithTopic(app, `  ${'я'.repeat(500)}  `, almaty('2026-12-17', '11:00'))

    expect(exact.statusCode).toBe(201)
    expect(padded.statusCode).toBe(201)
    expect(padded.json().topic).toBe('я'.repeat(500))
  })

  it('считает длину темы в символах, а не в единицах UTF-16: 500 эмодзи принимается, 501 отклоняется', async () => {
    const app = await createAppWithTypes()

    const accepted = await bookWithTopic(app, '😀'.repeat(500))
    const rejected = await bookWithTopic(app, '😀'.repeat(501), almaty('2026-12-17', '11:00'))

    expect(accepted.statusCode).toBe(201)
    expect(accepted.json().topic).toBe('😀'.repeat(500))
    expect(rejected.statusCode).toBe(400)
    expectMatchesContract('post', '/api/bookings', 400, rejected.json())
    expect(rejected.json()).toMatchObject({ code: 'validation_error' })
    expect(rejected.json().fields.topic).toEqual(expect.any(String))
    const list = await app.inject({ method: 'GET', url: '/api/bookings' })
    expect(list.json()).toHaveLength(1)
  })

  it('отклоняет тему из 501 символа ошибкой у поля и не создаёт запись', async () => {
    const app = await createAppWithTypes()

    const response = await bookWithTopic(app, 'я'.repeat(501))

    expect(response.statusCode).toBe(400)
    expectMatchesContract('post', '/api/bookings', 400, response.json())
    expect(response.json()).toMatchObject({ code: 'validation_error' })
    expect(response.json().fields.topic).toEqual(expect.any(String))
    const list = await app.inject({ method: 'GET', url: '/api/bookings' })
    expect(list.json()).toEqual([])
    expect(await freeStarts(app, 'intro')).toContain(startAt)
  })

  it.each([
    ['null', null],
    ['число', 42],
    ['объект', { text: 'тема' }],
  ])('отклоняет нестроковую тему (%s) ошибкой у поля topic и не создаёт запись', async (_name, topic) => {
    const app = await createAppWithTypes()

    const response = await bookWithTopic(app, topic)

    expect(response.statusCode).toBe(400)
    expectMatchesContract('post', '/api/bookings', 400, response.json())
    expect(response.json()).toMatchObject({ code: 'validation_error' })
    expect(response.json().fields.topic).toEqual(expect.any(String))
    const list = await app.inject({ method: 'GET', url: '/api/bookings' })
    expect(list.json()).toEqual([])
  })

  it('отклоняет занятое время с темой и не добавляет запись', async () => {
    const app = await createAppWithTypes()
    await book(app, 'intro', startAt)

    const response = await bookWithTopic(app, 'Обсудить найм')

    expect(response.statusCode).toBe(409)
    expect(response.json()).toMatchObject({ code: 'slot_taken' })
    const list = await app.inject({ method: 'GET', url: '/api/bookings' })
    expect(list.json()).toHaveLength(1)
    expect(list.json()[0]).not.toHaveProperty('topic')
  })

  it.each([
    ['поле не передано', undefined],
    ['пустая строка', ''],
    ['одни пробелы', ' \n\t '],
  ])('записывает без темы, если %s', async (_name, topic) => {
    const app = await createAppWithTypes()

    const response = await bookWithTopic(app, topic)

    expect(response.statusCode).toBe(201)
    expectMatchesContract('post', '/api/bookings', 201, response.json())
    expect(response.json()).not.toHaveProperty('topic')
  })
})
