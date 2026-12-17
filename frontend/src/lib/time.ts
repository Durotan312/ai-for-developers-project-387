/**
 * Время в интерфейсе показывается в поясе владельца, а не в поясе браузера.
 * Значения совпадают с правилами времени на сервере.
 */
export const OWNER_TIME_ZONE = 'Asia/Almaty'
export const OWNER_TIME_ZONE_LABEL = 'Алматы, UTC+05:00'
export const BOOKING_WINDOW_DAYS = 14

const dayKeyFormat = new Intl.DateTimeFormat('en-CA', {
  timeZone: OWNER_TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
})

const timeFormat = new Intl.DateTimeFormat('ru-RU', {
  timeZone: OWNER_TIME_ZONE,
  hour: '2-digit',
  minute: '2-digit',
})

const dayFormat = new Intl.DateTimeFormat('ru-RU', {
  timeZone: 'UTC',
  weekday: 'short',
  day: 'numeric',
  month: 'long',
})

/** День по времени владельца в виде `2026-12-17`. */
export function dayKey(moment: Date | string): string {
  return dayKeyFormat.format(new Date(moment))
}

/** Время по часам владельца: `10:30`. */
export function formatTime(moment: Date | string): string {
  return timeFormat.format(new Date(moment))
}

/** День для интерфейса: `чт, 17 декабря`. */
export function formatDay(key: string): string {
  return dayFormat.format(new Date(`${key}T00:00:00Z`))
}

/** Дни окна записи, начиная с сегодняшнего дня владельца. */
export function windowDays(now: Date): string[] {
  const [year, month, day] = dayKey(now).split('-').map(Number)

  return Array.from({ length: BOOKING_WINDOW_DAYS }, (_, index) =>
    new Date(Date.UTC(year, month - 1, day + index)).toISOString().slice(0, 10),
  )
}
