import { describe, expect, it } from 'vitest'
import { isWindowSlotStart, listWindowSlots, overlaps } from '../src/domain/time.js'

/** Момент по времени владельца (UTC+05:00). */
function almaty(date: string, time: string): Date {
  return new Date(`${date}T${time}:00+05:00`)
}

function interval(date: string, from: string, to: string) {
  return { startAt: almaty(date, from), endAt: almaty(date, to) }
}

describe('listWindowSlots', () => {
  const now = almaty('2026-12-17', '07:00')

  it('строит слоты с 09:00 до 18:00 с шагом 30 минут', () => {
    const slots = listWindowSlots(30, now)
    const firstDay = slots.filter((slot) => slot.startAt < almaty('2026-12-18', '00:00'))

    expect(firstDay).toHaveLength(18)
    expect(firstDay[0]).toEqual(interval('2026-12-17', '09:00', '09:30'))
    expect(firstDay[1].startAt).toEqual(almaty('2026-12-17', '09:30'))
    expect(firstDay.at(-1)).toEqual(interval('2026-12-17', '17:30', '18:00'))
  })

  it('слот длится столько, сколько тип встречи, и заканчивается не позже 18:00', () => {
    const slots = listWindowSlots(60, now)
    const firstDay = slots.filter((slot) => slot.startAt < almaty('2026-12-18', '00:00'))

    expect(firstDay).toHaveLength(17)
    expect(firstDay[0]).toEqual(interval('2026-12-17', '09:00', '10:00'))
    expect(firstDay.at(-1)).toEqual(interval('2026-12-17', '17:00', '18:00'))
  })

  it('окно занимает 14 календарных дней, начиная с сегодняшнего дня владельца', () => {
    const slots = listWindowSlots(30, now)

    expect(slots).toHaveLength(14 * 18)
    expect(slots[0].startAt).toEqual(almaty('2026-12-17', '09:00'))
    expect(slots.at(-1)?.startAt).toEqual(almaty('2026-12-30', '17:30'))
  })

  it('не возвращает слоты, время начала которых уже наступило', () => {
    const slots = listWindowSlots(30, almaty('2026-12-17', '12:00'))

    expect(slots[0].startAt).toEqual(almaty('2026-12-17', '12:30'))
  })

  it('после конца рабочего дня окно всё равно начинается с сегодняшнего дня', () => {
    const slots = listWindowSlots(30, almaty('2026-12-17', '19:00'))

    expect(slots[0].startAt).toEqual(almaty('2026-12-18', '09:00'))
    expect(slots.at(-1)?.startAt).toEqual(almaty('2026-12-30', '17:30'))
  })

  it('считает день по времени владельца, а не по UTC', () => {
    // 17 декабря 02:00 в Алматы это ещё 16 декабря по UTC.
    const slots = listWindowSlots(30, almaty('2026-12-17', '02:00'))

    expect(slots[0].startAt).toEqual(almaty('2026-12-17', '09:00'))
    expect(slots[0].startAt.toISOString()).toBe('2026-12-17T04:00:00.000Z')
  })

  it('длинная встреча помещается в рабочий день только с ранними стартами', () => {
    const slots = listWindowSlots(240, now)
    const firstDay = slots.filter((slot) => slot.startAt < almaty('2026-12-18', '00:00'))

    expect(firstDay.at(-1)).toEqual(interval('2026-12-17', '14:00', '18:00'))
  })
})

describe('isWindowSlotStart', () => {
  const now = almaty('2026-12-17', '10:10')

  it.each([
    ['ближайший старт на сетке', almaty('2026-12-17', '10:30'), 30, true],
    ['последний старт дня', almaty('2026-12-17', '17:30'), 30, true],
    ['последний день окна', almaty('2026-12-30', '09:00'), 30, true],
    ['время уже прошло', almaty('2026-12-17', '10:00'), 30, false],
    ['не на сетке стартов', almaty('2026-12-17', '10:45'), 30, false],
    ['до начала рабочего дня', almaty('2026-12-18', '08:30'), 30, false],
    ['встреча закончилась бы после 18:00', almaty('2026-12-17', '17:30'), 60, false],
    ['день после окна записи', almaty('2026-12-31', '09:00'), 30, false],
    ['некорректная дата', new Date('nope'), 30, false],
  ])('%s', (_name, startAt, duration, expected) => {
    expect(isWindowSlotStart(startAt, duration, now)).toBe(expected)
  })
})

describe('overlaps', () => {
  const booked = interval('2026-12-17', '10:00', '11:00')

  it.each([
    ['то же время', interval('2026-12-17', '10:00', '11:00'), true],
    ['частичное наложение в конце', interval('2026-12-17', '10:30', '11:00'), true],
    ['частичное наложение в начале', interval('2026-12-17', '09:30', '10:30'), true],
    ['интервал внутри', interval('2026-12-17', '10:15', '10:45'), true],
    ['интервал снаружи', interval('2026-12-17', '09:00', '12:00'), true],
    ['примыкает после', interval('2026-12-17', '11:00', '11:30'), false],
    ['примыкает до', interval('2026-12-17', '09:30', '10:00'), false],
    ['другой день', interval('2026-12-18', '10:00', '11:00'), false],
  ])('%s', (_name, candidate, expected) => {
    expect(overlaps(candidate, booked)).toBe(expected)
    expect(overlaps(booked, candidate)).toBe(expected)
  })
})
