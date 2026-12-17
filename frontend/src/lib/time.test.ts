import { describe, expect, it } from 'vitest'
import { dayKey, formatDay, formatTime, windowDays } from './time.ts'

describe('время в поясе владельца', () => {
  it('показывает время по Алматы независимо от пояса браузера', () => {
    expect(formatTime('2026-12-17T04:00:00.000Z')).toBe('09:00')
    expect(formatTime('2026-12-17T12:30:00.000Z')).toBe('17:30')
  })

  it('относит момент к дню владельца', () => {
    expect(dayKey('2026-12-16T20:00:00.000Z')).toBe('2026-12-17')
    expect(dayKey('2026-12-17T18:59:00.000Z')).toBe('2026-12-17')
  })

  it('подписывает день по-русски', () => {
    expect(formatDay('2026-12-17')).toBe('чт, 17 декабря')
  })

  it('окно записи это 14 дней, начиная с сегодняшнего дня владельца', () => {
    const days = windowDays(new Date('2026-12-16T20:00:00.000Z'))

    expect(days).toHaveLength(14)
    expect(days[0]).toBe('2026-12-17')
    expect(days.at(-1)).toBe('2026-12-30')
  })

  it('окно записи переходит через границу года', () => {
    expect(windowDays(new Date('2026-12-25T06:00:00.000Z')).at(-1)).toBe('2027-01-07')
  })
})
