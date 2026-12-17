import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import * as api from '../api/generated'
import { fail, ok } from '../test/api.ts'
import { renderApp } from '../test/render.tsx'

vi.mock('../api/generated')

const mockedApi = vi.mocked(api)

const intro = { id: 'intro', title: 'Знакомство', description: 'Короткий звонок', durationMinutes: 30 }

/** Слот по времени владельца (UTC+05:00). */
function slot(date: string, from: string, to: string) {
  return {
    startAt: new Date(`${date}T${from}:00+05:00`).toISOString(),
    endAt: new Date(`${date}T${to}:00+05:00`).toISOString(),
  }
}

describe('страница записи: выбор слота', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date('2026-12-17T07:00:00+05:00'))
    mockedApi.getEventType.mockResolvedValue(ok(intro))
    mockedApi.listSlots.mockResolvedValue(
      ok([
        slot('2026-12-17', '09:00', '09:30'),
        slot('2026-12-17', '09:30', '10:00'),
        slot('2026-12-19', '14:00', '14:30'),
      ]),
    )
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('с главного списка ведёт на выбор слота', async () => {
    const user = userEvent.setup()
    mockedApi.listEventTypes.mockResolvedValue(ok([intro]))
    renderApp('/book')

    await user.click(await screen.findByRole('link', { name: 'Выбрать: Знакомство' }))

    expect(await screen.findByRole('heading', { level: 2, name: 'Знакомство' })).toBeInTheDocument()
    expect(mockedApi.listSlots).toHaveBeenCalledWith({ path: { id: 'intro' } })
  })

  it('показывает 14 дней окна записи и слоты первого дня в поясе владельца', async () => {
    renderApp('/book/intro')

    const days = within(await screen.findByRole('group', { name: 'Дни окна записи' })).getAllByRole('button')
    expect(days).toHaveLength(14)
    expect(days[0]).toHaveTextContent('чт, 17 декабря')
    expect(days[0]).toHaveAttribute('aria-pressed', 'true')
    expect(days[13]).toHaveTextContent('ср, 30 декабря')

    const slots = within(screen.getByRole('group', { name: 'Свободные слоты' })).getAllByRole('button')
    expect(slots.map((button) => button.textContent)).toEqual(['09:00', '09:30'])
    expect(screen.getByText(/Алматы, UTC\+05:00/)).toBeInTheDocument()
  })

  it('показывает слоты выбранного дня', async () => {
    const user = userEvent.setup()
    renderApp('/book/intro')

    await user.click(await screen.findByRole('button', { name: 'сб, 19 декабря' }))

    const slots = within(screen.getByRole('group', { name: 'Свободные слоты' })).getAllByRole('button')
    expect(slots.map((button) => button.textContent)).toEqual(['14:00'])
  })

  it('сообщает, что в выбранном дне свободных слотов нет', async () => {
    const user = userEvent.setup()
    renderApp('/book/intro')

    await user.click(await screen.findByRole('button', { name: 'пт, 18 декабря' }))

    expect(screen.getByText('На этот день свободных слотов нет. Выберите другой день.')).toBeInTheDocument()
    expect(screen.queryByRole('group', { name: 'Свободные слоты' })).not.toBeInTheDocument()
  })

  it('открывает первый день, в котором есть слоты', async () => {
    mockedApi.listSlots.mockResolvedValue(ok([slot('2026-12-19', '14:00', '14:30')]))

    renderApp('/book/intro')

    expect(await screen.findByRole('button', { name: 'сб, 19 декабря' })).toHaveAttribute('aria-pressed', 'true')
  })

  it('сообщает, что такого типа встречи нет', async () => {
    const notFound = fail({ code: 'event_type_not_found' as const, message: 'Такого типа встречи нет.' }, 404)
    mockedApi.getEventType.mockResolvedValue(notFound)
    mockedApi.listSlots.mockResolvedValue(notFound)

    renderApp('/book/unknown')

    expect(await screen.findByText('Такого типа встречи нет')).toBeInTheDocument()
  })

  describe('создание записи', () => {
    async function chooseSlotAndFill(user: ReturnType<typeof userEvent.setup>) {
      renderApp('/book/intro')
      await user.click(await screen.findByRole('button', { name: '09:30' }))
      const form = screen.getByRole('form', { name: 'Данные для записи' })
      await user.type(within(form).getByLabelText(/Имя/), 'Айгерим')
      await user.type(within(form).getByLabelText(/Email/), 'guest@example.com')
      return form
    }

    it('записывает гостя на выбранный слот и показывает подтверждение', async () => {
      const user = userEvent.setup()
      const chosen = slot('2026-12-17', '09:30', '10:00')
      mockedApi.createBooking.mockResolvedValue(
        ok({
          id: '0b0f5c3e-8f0a-4e0e-9d55-2f7d1d1f3a10',
          eventTypeId: 'intro',
          eventTypeTitle: 'Знакомство',
          ...chosen,
          guestName: 'Айгерим',
          guestEmail: 'guest@example.com',
          createdAt: '2026-12-17T02:00:00.000Z',
        }),
      )

      const form = await chooseSlotAndFill(user)
      await user.click(within(form).getByRole('button', { name: 'Записаться на 09:30' }))

      expect(mockedApi.createBooking).toHaveBeenCalledWith({
        body: { eventTypeId: 'intro', startAt: chosen.startAt, guestName: 'Айгерим', guestEmail: 'guest@example.com' },
      })
      const confirmation = await screen.findByRole('status')
      expect(confirmation).toHaveTextContent('Вы записаны')
      expect(confirmation).toHaveTextContent('Знакомство')
      expect(confirmation).toHaveTextContent('чт, 17 декабря, 09:30–10:00')
      expect(screen.queryByRole('form', { name: 'Данные для записи' })).not.toBeInTheDocument()
    })

    it('отправляет тему из нескольких строк и показывает её на подтверждении', async () => {
      const user = userEvent.setup()
      const chosen = slot('2026-12-17', '09:30', '10:00')
      mockedApi.createBooking.mockResolvedValue(
        ok({
          id: '0b0f5c3e-8f0a-4e0e-9d55-2f7d1d1f3a10',
          eventTypeId: 'intro',
          eventTypeTitle: 'Знакомство',
          ...chosen,
          guestName: 'Айгерим',
          guestEmail: 'guest@example.com',
          topic: 'Обсудить найм\nи бюджет',
          createdAt: '2026-12-17T02:00:00.000Z',
        }),
      )

      const form = await chooseSlotAndFill(user)
      await user.type(within(form).getByLabelText(/Тема разговора/), 'Обсудить найм{Enter}и бюджет')
      await user.click(within(form).getByRole('button', { name: 'Записаться на 09:30' }))

      expect(mockedApi.createBooking).toHaveBeenCalledWith({
        body: expect.objectContaining({ topic: 'Обсудить найм\nи бюджет' }),
      })
      const confirmation = await screen.findByRole('status')
      expect(confirmation).toHaveTextContent('Тема разговора: Обсудить найм и бюджет')
    })

    it('без темы не отправляет её и ничего не показывает про тему на подтверждении', async () => {
      const user = userEvent.setup()
      const chosen = slot('2026-12-17', '09:30', '10:00')
      mockedApi.createBooking.mockResolvedValue(
        ok({
          id: '0b0f5c3e-8f0a-4e0e-9d55-2f7d1d1f3a10',
          eventTypeId: 'intro',
          eventTypeTitle: 'Знакомство',
          ...chosen,
          guestName: 'Айгерим',
          guestEmail: 'guest@example.com',
          createdAt: '2026-12-17T02:00:00.000Z',
        }),
      )

      const form = await chooseSlotAndFill(user)
      await user.type(within(form).getByLabelText(/Тема разговора/), '   ')
      await user.click(within(form).getByRole('button', { name: 'Записаться на 09:30' }))

      const confirmation = await screen.findByRole('status')
      const body = mockedApi.createBooking.mock.calls[0]?.[0]?.body
      expect(body).toBeDefined()
      expect(Object.keys(body ?? {})).not.toContain('topic')
      expect(confirmation).not.toHaveTextContent('Тема разговора')
    })

    it('показывает ошибку у поля темы и не теряет введённый текст', async () => {
      const user = userEvent.setup()
      mockedApi.createBooking.mockResolvedValue(
        fail(
          {
            code: 'validation_error' as const,
            message: 'Проверьте данные запроса.',
            fields: { topic: 'Тема разговора не длиннее 500 символов.' },
          },
          400,
        ),
      )

      const form = await chooseSlotAndFill(user)
      await user.type(within(form).getByLabelText(/Тема разговора/), 'Длинная тема')
      await user.click(within(form).getByRole('button', { name: 'Записаться на 09:30' }))

      expect(await within(form).findByText('Тема разговора не длиннее 500 символов.')).toBeInTheDocument()
      expect(within(form).getByLabelText(/Тема разговора/)).toHaveValue('Длинная тема')
    })

    it('при конфликте показывает сообщение и обновляет список слотов', async () => {
      const user = userEvent.setup()
      mockedApi.createBooking.mockResolvedValue(
        fail({ code: 'slot_taken' as const, message: 'Это время уже занято. Выберите другой слот.' }, 409),
      )

      const form = await chooseSlotAndFill(user)
      mockedApi.listSlots.mockResolvedValue(ok([slot('2026-12-17', '09:00', '09:30')]))
      await user.click(within(form).getByRole('button', { name: 'Записаться на 09:30' }))

      expect(await screen.findByRole('alert')).toHaveTextContent('Это время только что заняли. Выберите другой слот.')
      const slots = within(screen.getByRole('group', { name: 'Свободные слоты' })).getAllByRole('button')
      expect(slots.map((button) => button.textContent)).toEqual(['09:00'])
      expect(screen.queryByRole('form', { name: 'Данные для записи' })).not.toBeInTheDocument()
    })

    it('показывает ошибки рядом с полями', async () => {
      const user = userEvent.setup()
      mockedApi.createBooking.mockResolvedValue(
        fail(
          {
            code: 'validation_error' as const,
            message: 'Проверьте данные запроса.',
            fields: { guestEmail: 'Укажите корректный email.' },
          },
          400,
        ),
      )

      const form = await chooseSlotAndFill(user)
      await user.click(within(form).getByRole('button', { name: 'Записаться на 09:30' }))

      expect(await within(form).findByText('Укажите корректный email.')).toBeInTheDocument()
      expect(within(form).getByLabelText(/Имя/)).toHaveValue('Айгерим')
    })
  })
})
