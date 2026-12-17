import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import * as api from '../api/generated'
import { ok } from '../test/api.ts'
import { renderApp } from '../test/render.tsx'

vi.mock('../api/generated')

describe('главная страница', () => {
  beforeEach(() => {
    vi.mocked(api).listEventTypes.mockResolvedValue(ok([]))
  })

  it('рассказывает про сервис и шаги записи', () => {
    renderApp('/')

    expect(screen.getByRole('heading', { level: 1, name: 'Запись на звонок' })).toBeInTheDocument()
    expect(screen.getByRole('list', { name: 'Как записаться' })).toBeInTheDocument()
    expect(screen.getAllByRole('listitem')).toHaveLength(3)
  })

  it('ведёт на страницу записи', async () => {
    const user = userEvent.setup()
    renderApp('/')

    const link = screen.getByRole('link', { name: 'Записаться на звонок' })
    expect(link).toHaveAttribute('href', '/book')

    await user.click(link)

    expect(await screen.findByRole('heading', { level: 2, name: 'Выберите тип встречи' })).toBeInTheDocument()
  })

  it('со страницы записи можно вернуться на главную', async () => {
    const user = userEvent.setup()
    renderApp('/book')

    await user.click(screen.getByRole('link', { name: 'Вернуться на главную' }))

    expect(screen.getByRole('list', { name: 'Как записаться' })).toBeInTheDocument()
  })
})
