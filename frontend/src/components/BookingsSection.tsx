import { Alert, Card, Group, Loader, Stack, Text } from '@mantine/core'
import { useEffect, useState } from 'react'
import { type Booking, listBookings } from '../api/generated'
import { dayKey, formatDay, formatTime, OWNER_TIME_ZONE_LABEL } from '../lib/time.ts'

type BookingsState = { status: 'loading' } | { status: 'error' } | { status: 'ready'; bookings: Booking[] }

/** Предстоящие записи всех типов встреч для страницы владельца. */
export function BookingsSection() {
  const [state, setState] = useState<BookingsState>({ status: 'loading' })

  useEffect(() => {
    let cancelled = false

    listBookings()
      .then(({ data }) => {
        if (!cancelled) {
          setState(data ? { status: 'ready', bookings: data } : { status: 'error' })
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

  if (state.status === 'loading') {
    return <Loader aria-label="Загружаем записи" />
  }

  if (state.status === 'error') {
    return (
      <Alert color="red" title="Не удалось загрузить записи">
        Обновите страницу или попробуйте позже.
      </Alert>
    )
  }

  if (state.bookings.length === 0) {
    return <Text c="dimmed">Предстоящих записей пока нет.</Text>
  }

  return (
    <Stack gap="sm">
      <Text size="sm" c="dimmed">
        Время указано по часам владельца ({OWNER_TIME_ZONE_LABEL}).
      </Text>
      <Stack gap="sm" component="ul" aria-label="Предстоящие записи" p={0} m={0} style={{ listStyle: 'none' }}>
        {state.bookings.map((booking) => (
          <Card key={booking.id} component="li" withBorder padding="md" radius="md">
            <Group justify="space-between" align="flex-start">
              <Stack gap={4}>
                <Text fw={600}>
                  {formatDay(dayKey(booking.startAt))}, {formatTime(booking.startAt)}–{formatTime(booking.endAt)}
                </Text>
                <Text size="sm">{booking.eventTypeTitle}</Text>
                {booking.topic && (
                  <Text size="sm" style={{ whiteSpace: 'pre-wrap' }}>
                    Тема разговора: {booking.topic}
                  </Text>
                )}
              </Stack>
              <Stack gap={4} align="flex-end">
                <Text size="sm">{booking.guestName}</Text>
                <Text size="sm" c="dimmed">
                  {booking.guestEmail}
                </Text>
              </Stack>
            </Group>
          </Card>
        ))}
      </Stack>
    </Stack>
  )
}
