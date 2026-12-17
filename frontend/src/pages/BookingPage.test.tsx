import { screen, within } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import * as api from '../api/generated'
import { ok } from '../test/api.ts'
import { renderApp } from '../test/render.tsx'

vi.mock('../api/generated')

const mockedApi = vi.mocked(api)

describe('страница записи', () => {
  beforeEach(() => {
    vi.resetAllMocks()
  })

  it('показывает типы встреч с названием, описанием и длительностью', async () => {
    mockedApi.listEventTypes.mockResolvedValue(
      ok([
        { id: 'intro', title: 'Знакомство', description: 'Короткий звонок', durationMinutes: 30 },
        { id: 'consultation', title: 'Консультация', description: '', durationMinutes: 90 },
      ]),
    )

    renderApp('/book')

    const list = await screen.findByRole('list', { name: 'Типы встреч' })
    const items = within(list).getAllByRole('listitem')

    expect(items).toHaveLength(2)
    expect(within(items[0]).getByText('Знакомство')).toBeInTheDocument()
    expect(within(items[0]).getByText('Короткий звонок')).toBeInTheDocument()
    expect(within(items[0]).getByText('30 мин')).toBeInTheDocument()
    expect(within(items[1]).getByText('Консультация')).toBeInTheDocument()
    expect(within(items[1]).getByText('1 ч 30 мин')).toBeInTheDocument()
  })

  it('показывает пустое состояние, когда типов встреч нет', async () => {
    mockedApi.listEventTypes.mockResolvedValue(ok([]))

    renderApp('/book')

    expect(await screen.findByText('Владелец пока не добавил ни одного типа встречи.')).toBeInTheDocument()
  })

  it('показывает сообщение, если типы встреч не загрузились', async () => {
    mockedApi.listEventTypes.mockRejectedValue(new Error('network'))

    renderApp('/book')

    expect(await screen.findByText('Не удалось загрузить типы встреч')).toBeInTheDocument()
  })
})
