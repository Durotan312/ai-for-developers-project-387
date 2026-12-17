import { randomUUID } from 'node:crypto'
import fastifyStatic from '@fastify/static'
import Fastify, { type FastifyInstance } from 'fastify'
import type { Booking } from './domain/model.js'
import { isWindowSlotStart, listWindowSlots } from './domain/time.js'
import { ApiError, validationError } from './errors.js'
import { defaultEventTypes, MemoryStore } from './store.js'
import { parseBookingInput, parseEventType } from './validation.js'

export interface AppOptions {
  /** Создавать типы встреч по умолчанию. В тестах хранилище пустое. */
  seed?: boolean
  store?: MemoryStore
  /** Текущее время. Тесты подставляют своё, чтобы окно записи не зависело от системных часов. */
  now?: () => Date
  /** Директория с собранным интерфейсом. Если задана, сервер отдаёт его вместе с API. */
  staticDir?: string
}

export function buildApp(options: AppOptions = {}): FastifyInstance {
  const app = Fastify({ logger: process.env.NODE_ENV !== 'test' })
  const store = options.store ?? new MemoryStore(options.seed ? defaultEventTypes : [])
  const now = options.now ?? (() => new Date())

  app.setErrorHandler((error, _request, reply) => {
    if (error instanceof ApiError) {
      return reply.status(error.statusCode).send(error.toBody())
    }

    const statusCode = (error as { statusCode?: number }).statusCode
    if (statusCode !== undefined && statusCode >= 400 && statusCode < 500) {
      // Невалидный JSON, неверный Content-Type и подобное: отвечаем в формате контракта.
      return reply.status(400).send(validationError({ body: 'Тело запроса должно быть корректным JSON.' }).toBody())
    }

    app.log.error(error)
    return reply.status(500).send({ code: 'internal_error', message: 'Внутренняя ошибка сервера.' })
  })

  if (options.staticDir) {
    app.register(fastifyStatic, { root: options.staticDir })
  }

  app.setNotFoundHandler((request, reply) => {
    const isApi = request.url === '/api' || request.url.startsWith('/api/')

    if (!isApi && options.staticDir && request.method === 'GET') {
      // Маршруты интерфейса живут на клиенте: прямые ссылки вроде /book отдаём как index.html.
      return reply.sendFile('index.html')
    }

    return reply.status(404).send({ code: 'not_found', message: 'Такого адреса нет.' })
  })

  app.get('/api/health', async () => ({ status: 'ok' }))

  app.get('/api/event-types', async () => store.listEventTypes())

  app.post('/api/event-types', async (request, reply) => {
    const eventType = parseEventType(request.body)

    if (!store.addEventType(eventType)) {
      throw new ApiError(409, 'event_type_exists', 'Тип встречи с таким идентификатором уже есть.', {
        id: 'Этот идентификатор уже занят.',
      })
    }

    return reply.status(201).send(eventType)
  })

  app.get<{ Params: { id: string } }>('/api/event-types/:id', async (request) => {
    return requireEventType(store, request.params.id)
  })

  app.get<{ Params: { id: string } }>('/api/event-types/:id/slots', async (request) => {
    const eventType = requireEventType(store, request.params.id)

    return listWindowSlots(eventType.durationMinutes, now()).filter((slot) => store.isFree(slot))
  })

  app.get('/api/bookings', async () => store.listUpcomingBookings(now()))

  app.post('/api/bookings', async (request, reply) => {
    const input = parseBookingInput(request.body)
    const eventType = requireEventType(store, input.eventTypeId)
    const current = now()

    if (!isWindowSlotStart(input.startAt, eventType.durationMinutes, current)) {
      throw new ApiError(422, 'slot_unavailable', 'На это время записаться нельзя. Выберите слот из списка.')
    }

    const booking: Booking = {
      id: randomUUID(),
      eventTypeId: eventType.id,
      eventTypeTitle: eventType.title,
      startAt: input.startAt,
      endAt: new Date(input.startAt.getTime() + eventType.durationMinutes * 60_000),
      guestName: input.guestName,
      guestEmail: input.guestEmail,
      ...(input.topic !== undefined && { topic: input.topic }),
      createdAt: current,
    }

    if (!store.addBooking(booking)) {
      throw new ApiError(409, 'slot_taken', 'Это время уже занято. Выберите другой слот.')
    }

    return reply.status(201).send(booking)
  })

  return app
}

function requireEventType(store: MemoryStore, id: string) {
  const eventType = store.getEventType(id)

  if (!eventType) {
    throw new ApiError(404, 'event_type_not_found', 'Такого типа встречи нет.')
  }

  return eventType
}
