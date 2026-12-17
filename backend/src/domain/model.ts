export interface EventType {
  id: string
  title: string
  description: string
  durationMinutes: number
}

/** Полуинтервал времени: начало включено, конец нет. */
export interface Interval {
  startAt: Date
  endAt: Date
}

export type Slot = Interval

export interface Booking extends Interval {
  id: string
  eventTypeId: string
  eventTypeTitle: string
  guestName: string
  guestEmail: string
  /** Тема разговора; отсутствует, если гость её не указал. */
  topic?: string
  createdAt: Date
}
