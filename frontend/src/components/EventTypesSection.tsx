import { Alert, Loader, Text } from '@mantine/core'
import type { ReactNode } from 'react'
import type { EventType } from '../api/generated'
import type { EventTypesState } from '../lib/useEventTypes.ts'
import { EventTypeList } from './EventTypeList.tsx'

interface EventTypesSectionProps {
  state: EventTypesState
  emptyText: string
  renderAction?: (eventType: EventType) => ReactNode
}

/** Список типов встреч вместе с состояниями загрузки, ошибки и пустого списка. */
export function EventTypesSection({ state, emptyText, renderAction }: EventTypesSectionProps) {
  if (state.status === 'loading') {
    return <Loader aria-label="Загружаем типы встреч" />
  }

  if (state.status === 'error') {
    return (
      <Alert color="red" title="Не удалось загрузить типы встреч">
        Обновите страницу или попробуйте позже.
      </Alert>
    )
  }

  if (state.eventTypes.length === 0) {
    return <Text c="dimmed">{emptyText}</Text>
  }

  return <EventTypeList eventTypes={state.eventTypes} renderAction={renderAction} />
}
