import type { EventType } from './domain/model.js'
import { validationError } from './errors.js'

export const DURATION_MIN = 15
export const DURATION_MAX = 240
export const DURATION_STEP = 15

const EVENT_TYPE_ID = /^[a-z0-9-]{3,40}$/

function asRecord(body: unknown): Record<string, unknown> {
  return typeof body === 'object' && body !== null && !Array.isArray(body) ? (body as Record<string, unknown>) : {}
}

/** Проверяет тело создания типа встречи и возвращает очищенные данные или бросает ошибку 400. */
export function parseEventType(body: unknown): EventType {
  const input = asRecord(body)
  const fields: Record<string, string> = {}

  const id = typeof input.id === 'string' ? input.id.trim() : ''
  if (!EVENT_TYPE_ID.test(id)) {
    fields.id = 'От 3 до 40 символов: латинские буквы в нижнем регистре, цифры и дефис.'
  }

  const title = typeof input.title === 'string' ? input.title.trim() : ''
  if (title.length < 1 || title.length > 100) {
    fields.title = 'Название обязательно, не длиннее 100 символов.'
  }

  const description = typeof input.description === 'string' ? input.description.trim() : ''
  if (input.description !== undefined && typeof input.description !== 'string') {
    fields.description = 'Описание должно быть строкой.'
  } else if (description.length > 500) {
    fields.description = 'Описание не длиннее 500 символов.'
  }

  const duration = input.durationMinutes
  if (
    typeof duration !== 'number' ||
    !Number.isInteger(duration) ||
    duration < DURATION_MIN ||
    duration > DURATION_MAX ||
    duration % DURATION_STEP !== 0
  ) {
    fields.durationMinutes = `Длительность от ${DURATION_MIN} до ${DURATION_MAX} минут, кратна ${DURATION_STEP}.`
  }

  if (Object.keys(fields).length > 0) {
    throw validationError(fields)
  }

  return { id, title, description, durationMinutes: duration as number }
}

export interface BookingInput {
  eventTypeId: string
  startAt: Date
  guestName: string
  guestEmail: string
  topic?: string
}

export const TOPIC_MAX = 500

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const ISO_DATE_TIME = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:\d{2})$/

/** Проверяет тело создания записи и возвращает очищенные данные или бросает ошибку 400. */
export function parseBookingInput(body: unknown): BookingInput {
  const input = asRecord(body)
  const fields: Record<string, string> = {}

  const eventTypeId = typeof input.eventTypeId === 'string' ? input.eventTypeId.trim() : ''
  if (eventTypeId.length === 0) {
    fields.eventTypeId = 'Укажите тип встречи.'
  }

  const startAt = typeof input.startAt === 'string' && ISO_DATE_TIME.test(input.startAt) ? new Date(input.startAt) : null
  if (!startAt || Number.isNaN(startAt.getTime())) {
    fields.startAt = 'Укажите начало слота в формате ISO 8601 с часовым поясом.'
  }

  const guestName = typeof input.guestName === 'string' ? input.guestName.trim() : ''
  if (guestName.length < 1 || guestName.length > 100) {
    fields.guestName = 'Укажите имя, не длиннее 100 символов.'
  }

  const guestEmail = typeof input.guestEmail === 'string' ? input.guestEmail.trim() : ''
  if (guestEmail.length > 254 || !EMAIL.test(guestEmail)) {
    fields.guestEmail = 'Укажите корректный email.'
  }

  let topic: string | undefined
  if (input.topic !== undefined && input.topic !== null) {
    if (typeof input.topic !== 'string') {
      fields.topic = 'Тема разговора должна быть строкой.'
    } else {
      topic = input.topic.trim()
      if ([...topic].length > TOPIC_MAX) {
        fields.topic = `Тема разговора не длиннее ${TOPIC_MAX} символов.`
      } else if (topic.length === 0) {
        topic = undefined
      }
    }
  }

  if (Object.keys(fields).length > 0) {
    throw validationError(fields)
  }

  return { eventTypeId, startAt: startAt as Date, guestName, guestEmail, ...(topic !== undefined && { topic }) }
}
