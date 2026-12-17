import { useCallback, useEffect, useState } from 'react'
import { type EventType, listEventTypes } from '../api/generated'

export type EventTypesState =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'ready'; eventTypes: EventType[] }

/** Загружает типы встреч и позволяет добавить только что созданный тип без повторного запроса. */
export function useEventTypes() {
  const [state, setState] = useState<EventTypesState>({ status: 'loading' })

  useEffect(() => {
    let cancelled = false

    listEventTypes()
      .then(({ data }) => {
        if (!cancelled) {
          setState(data ? { status: 'ready', eventTypes: data } : { status: 'error' })
        }
      })
      .catch(() => {
        if (!cancelled) {
          setState({ status: 'error' })
        }
      })

    return () => {
      cancelled = true
    }
  }, [])

  const add = useCallback((eventType: EventType) => {
    setState((current) =>
      current.status === 'ready'
        ? { status: 'ready', eventTypes: [...current.eventTypes, eventType] }
        : { status: 'ready', eventTypes: [eventType] },
    )
  }, [])

  return { state, add }
}
