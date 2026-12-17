import type { Interval, Slot } from './model.js'

/** Часовой пояс владельца. В нём заданы рабочие часы и границы дней. */
export const OWNER_TIME_ZONE = 'Asia/Almaty'
/** Смещение пояса владельца от UTC. В Asia/Almaty нет перехода на летнее время, поэтому оно постоянное. */
export const OWNER_UTC_OFFSET_MINUTES = 5 * 60

export const WORK_START_MINUTES = 9 * 60
export const WORK_END_MINUTES = 18 * 60
/** Шаг стартов слотов, общий для всех типов встреч. */
export const SLOT_STEP_MINUTES = 30
/** Окно записи: сегодняшний день владельца и ещё 13. */
export const BOOKING_WINDOW_DAYS = 14

const MINUTE = 60_000
const DAY = 24 * 60 * MINUTE

/** Начало суток владельца, в которые попадает момент, в миллисекундах UTC. */
function ownerDayStart(moment: Date): number {
  const offset = OWNER_UTC_OFFSET_MINUTES * MINUTE
  return Math.floor((moment.getTime() + offset) / DAY) * DAY - offset
}

/**
 * Все слоты типа встречи в окне записи без учёта занятости.
 * Слоты, время начала которых уже наступило, не возвращаются.
 */
export function listWindowSlots(durationMinutes: number, now: Date): Slot[] {
  const slots: Slot[] = []
  const firstDay = ownerDayStart(now)

  for (let day = 0; day < BOOKING_WINDOW_DAYS; day += 1) {
    const dayStart = firstDay + day * DAY

    for (
      let start = WORK_START_MINUTES;
      start + durationMinutes <= WORK_END_MINUTES;
      start += SLOT_STEP_MINUTES
    ) {
      const startAt = dayStart + start * MINUTE

      if (startAt > now.getTime()) {
        slots.push({ startAt: new Date(startAt), endAt: new Date(startAt + durationMinutes * MINUTE) })
      }
    }
  }

  return slots
}

/** Является ли момент началом слота для встречи такой длительности: окно, рабочие часы, сетка стартов, не в прошлом. */
export function isWindowSlotStart(startAt: Date, durationMinutes: number, now: Date): boolean {
  const start = startAt.getTime()

  if (Number.isNaN(start) || start <= now.getTime()) {
    return false
  }

  const dayStart = ownerDayStart(startAt)
  const dayIndex = Math.round((dayStart - ownerDayStart(now)) / DAY)
  const minutes = (start - dayStart) / MINUTE

  return (
    dayIndex >= 0 &&
    dayIndex < BOOKING_WINDOW_DAYS &&
    minutes >= WORK_START_MINUTES &&
    minutes + durationMinutes <= WORK_END_MINUTES &&
    (minutes - WORK_START_MINUTES) % SLOT_STEP_MINUTES === 0
  )
}

/** Пересекаются ли два полуинтервала. Примыкание пересечением не считается. */
export function overlaps(a: Interval, b: Interval): boolean {
  return a.startAt.getTime() < b.endAt.getTime() && b.startAt.getTime() < a.endAt.getTime()
}
