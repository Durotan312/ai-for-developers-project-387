import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import * as api from '../api/generated'
import { fail, ok } from '../test/api.ts'
import { renderApp } from '../test/render.tsx'

vi.mock('../api/generated')

const mockedApi = vi.mocked(api)

const intro = { id: 'intro', title: 'Знакомство', description: 'Короткий звонок', durationMinutes: 30 }

async function fillForm(user: ReturnType<typeof userEvent.setup>) {
  const form = screen.getByRole('form', { name: 'Новый тип встречи' })
  await user.type(within(form).getByLabelText(/Идентификатор/), 'demo')
  await user.type(within(form).getByLabelText(/Название/), 'Демо')
  await user.type(within(form).getByLabelText(/Описание/), 'Показ продукта')
  const duration = within(form).getByLabelText(/Длительность/)
  await user.clear(duration)
  await user.type(duration, '45')
  return form
}

describe('страница владельца', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    mockedApi.listEventTypes.mockResolvedValue(ok([intro]))
    mockedApi.listBookings.mockResolvedValue(ok([]))
  })

  it('показывает существующие типы встреч', async () => {
    renderApp('/owner')

    const list = await screen.findByRole('list', { name: 'Типы встреч' })
    expect(within(list).getByText('Знакомство')).toBeInTheDocument()
  })

  it('показывает пустое состояние, когда типов встреч нет', async () => {
    mockedApi.listEventTypes.mockResolvedValue(ok([]))

    renderApp('/owner')

    expect(await screen.findByText('Типов встреч пока нет. Создайте первый ниже.')).toBeInTheDocument()
  })

  it('создаёт тип встречи и добавляет его в список', async () => {
    const user = userEvent.setup()
    const created = { id: 'demo', title: 'Демо', description: 'Показ продукта', durationMinutes: 45 }
    mockedApi.createEventType.mockResolvedValue(ok(created))
    renderApp('/owner')
    await screen.findByRole('list', { name: 'Типы встреч' })

    const form = await fillForm(user)
    await user.click(within(form).getByRole('button', { name: 'Создать тип встречи' }))

    expect(mockedApi.createEventType).toHaveBeenCalledWith({ body: created })
    const list = screen.getByRole('list', { name: 'Типы встреч' })
    expect(await within(list).findByText('Демо')).toBeInTheDocument()
    expect(within(list).getByText('45 мин')).toBeInTheDocument()
    expect(within(form).getByLabelText(/Идентификатор/)).toHaveValue('')
  })

  it('показывает ошибку рядом с полем, если идентификатор занят', async () => {
    const user = userEvent.setup()
    mockedApi.createEventType.mockResolvedValue(
      fail(
        {
          code: 'event_type_exists' as const,
          message: 'Тип встречи с таким идентификатором уже есть.',
          fields: { id: 'Этот идентификатор уже занят.' },
        },
        409,
      ),
    )
    renderApp('/owner')
    await screen.findByRole('list', { name: 'Типы встреч' })

    const form = await fillForm(user)
    await user.click(within(form).getByRole('button', { name: 'Создать тип встречи' }))

    expect(await within(form).findByText('Этот идентификатор уже занят.')).toBeInTheDocument()
    expect(within(form).getByLabelText(/Идентификатор/)).toHaveValue('demo')
  })

  it('показывает сообщение, если сервер недоступен', async () => {
    const user = userEvent.setup()
    mockedApi.createEventType.mockRejectedValue(new Error('network'))
    renderApp('/owner')
    await screen.findByRole('list', { name: 'Типы встреч' })

    const form = await fillForm(user)
    await user.click(within(form).getByRole('button', { name: 'Создать тип встречи' }))

    expect(await within(form).findByRole('alert')).toHaveTextContent('Не удалось создать тип встречи')
  })

  it('показывает предстоящие записи всех типов в поясе владельца', async () => {
    mockedApi.listBookings.mockResolvedValue(
      ok([
        {
          id: '0b0f5c3e-8f0a-4e0e-9d55-2f7d1d1f3a10',
          eventTypeId: 'intro',
          eventTypeTitle: 'Знакомство',
          startAt: '2026-12-17T05:00:00.000Z',
          endAt: '2026-12-17T05:30:00.000Z',
          guestName: 'Айгерим',
          guestEmail: 'aigerim@example.com',
          topic: 'Обсудить найм\nи бюджет',
          createdAt: '2026-12-17T02:00:00.000Z',
        },
        {
          id: '5d2a4c1e-3b6f-4a7d-8c9e-1f2a3b4c5d6e',
          eventTypeId: 'consultation',
          eventTypeTitle: 'Консультация',
          startAt: '2026-12-18T10:00:00.000Z',
          endAt: '2026-12-18T11:00:00.000Z',
          guestName: 'Данияр',
          guestEmail: 'daniyar@example.com',
          createdAt: '2026-12-17T03:00:00.000Z',
        },
      ]),
    )

    renderApp('/owner')

    const items = within(await screen.findByRole('list', { name: 'Предстоящие записи' })).getAllByRole('listitem')
    expect(items).toHaveLength(2)
    expect(items[0]).toHaveTextContent('чт, 17 декабря, 10:00–10:30')
    expect(items[0]).toHaveTextContent('Знакомство')
    expect(items[0]).toHaveTextContent('Айгерим')
    expect(items[0]).toHaveTextContent('aigerim@example.com')
    expect(items[0]).toHaveTextContent('Тема разговора: Обсудить найм')
    expect(items[0]).toHaveTextContent('и бюджет')
    expect(items[1]).not.toHaveTextContent('Тема разговора')
    expect(items[1]).toHaveTextContent('пт, 18 декабря, 15:00–16:00')
    expect(items[1]).toHaveTextContent('Консультация')
  })

  it('показывает пустое состояние, когда записей нет', async () => {
    renderApp('/owner')

    expect(await screen.findByText('Предстоящих записей пока нет.')).toBeInTheDocument()
  })

  it('показывает сообщение, если записи не загрузились', async () => {
    mockedApi.listBookings.mockRejectedValue(new Error('network'))

    renderApp('/owner')

    expect(await screen.findByText('Не удалось загрузить записи')).toBeInTheDocument()
  })
})
