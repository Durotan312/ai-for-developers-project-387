import type { Booking, EventType, Interval } from './domain/model.js'
import { overlaps } from './domain/time.js'

export const defaultEventTypes: EventType[] = [
  {
    id: 'intro',
    title: 'Знакомство',
    description: 'Короткий звонок, чтобы познакомиться и обсудить задачу.',
    durationMinutes: 30,
  },
  {
    id: 'consultation',
    title: 'Консультация',
    description: 'Подробный разбор вопроса с ответами и рекомендациями.',
    durationMinutes: 60,
  },
]

/** Хранилище в памяти процесса: перезапуск сбрасывает данные. */
export class MemoryStore {
  private readonly eventTypes = new Map<string, EventType>()
  private readonly bookings: Booking[] = []

  constructor(initialEventTypes: EventType[] = []) {
    for (const eventType of initialEventTypes) {
      this.eventTypes.set(eventType.id, eventType)
    }
  }

  listEventTypes(): EventType[] {
    return [...this.eventTypes.values()]
  }

  getEventType(id: string): EventType | undefined {
    return this.eventTypes.get(id)
  }

  /** Возвращает false, если идентификатор уже занят. */
  addEventType(eventType: EventType): boolean {
    if (this.eventTypes.has(eventType.id)) {
      return false
    }

    this.eventTypes.set(eventType.id, eventType)
    return true
  }

  /** Записи, которые ещё не закончились, по возрастанию времени начала. */
  listUpcomingBookings(now: Date): Booking[] {
    return this.bookings
      .filter((booking) => booking.endAt.getTime() > now.getTime())
      .toSorted((a, b) => a.startAt.getTime() - b.startAt.getTime())
  }

  /** Свободен ли интервал: не пересекается ни с одной записью любого типа встречи. */
  isFree(interval: Interval): boolean {
    return !this.bookings.some((booking) => overlaps(booking, interval))
  }

  /**
   * Сохраняет запись, если её время свободно. Возвращает false при пересечении.
   * Проверка и сохранение идут одним синхронным шагом, поэтому из двух одновременных
   * запросов на пересекающееся время проходит ровно один.
   */
  addBooking(booking: Booking): boolean {
    if (!this.isFree(booking)) {
      return false
    }

    this.bookings.push(booking)
    return true
  }
}
