import { Alert, Anchor, Badge, Container, Group, Loader, Stack, Text, Title } from '@mantine/core'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router'
import { type Booking, type EventType, getEventType, listSlots, type Slot } from '../api/generated'
import { BookingForm } from '../components/BookingForm.tsx'
import { SlotPicker } from '../components/SlotPicker.tsx'
import { formatDuration } from '../lib/format.ts'
import { dayKey, formatDay, formatTime, OWNER_TIME_ZONE_LABEL, windowDays } from '../lib/time.ts'

type PageState =
  | { status: 'loading' }
  | { status: 'not-found' }
  | { status: 'error' }
  | { status: 'ready'; eventType: EventType; slots: Slot[] }

function groupByDay(slots: Slot[]): Map<string, Slot[]> {
  const byDay = new Map<string, Slot[]>()

  for (const slot of slots) {
    const key = dayKey(slot.startAt)
    byDay.set(key, [...(byDay.get(key) ?? []), slot])
  }

  return byDay
}

export function EventTypeBookingPage() {
  const { eventTypeId = '' } = useParams()
  const [state, setState] = useState<PageState>({ status: 'loading' })
  const [selectedDay, setSelectedDay] = useState<string | null>(null)
  const [selectedSlot, setSelectedSlot] = useState<Slot | null>(null)
  const [booking, setBooking] = useState<Booking | null>(null)
  const [slotNotice, setSlotNotice] = useState<string | null>(null)
  const [days] = useState(() => windowDays(new Date()))

  const load = useCallback(async (): Promise<PageState> => {
    try {
      const [eventType, slots] = await Promise.all([
        getEventType({ path: { id: eventTypeId } }),
        listSlots({ path: { id: eventTypeId } }),
      ])

      if (eventType.data && slots.data) {
        return { status: 'ready', eventType: eventType.data, slots: slots.data }
      }

      return eventType.response?.status === 404 ? { status: 'not-found' } : { status: 'error' }
    } catch {
      return { status: 'error' }
    }
  }, [eventTypeId])

  useEffect(() => {
    let cancelled = false

    load().then((next) => {
      if (!cancelled) {
        setState(next)
      }
    })

    return () => {
      cancelled = true
    }
  }, [load])

  async function handleSlotLost(message: string) {
    setSlotNotice(message)
    setSelectedSlot(null)
    setState(await load())
  }

  const slotsByDay = useMemo(() => groupByDay(state.status === 'ready' ? state.slots : []), [state])
  const firstDayWithSlots = days.find((day) => slotsByDay.has(day)) ?? days[0]
  const day = selectedDay ?? firstDayWithSlots

  return (
    <Container size="sm" py={80}>
      <Stack gap="lg">
        <Title order={1}>Запись на звонок</Title>

        {state.status === 'loading' && <Loader aria-label="Загружаем свободные слоты" />}

        {state.status === 'not-found' && (
          <Alert color="yellow" title="Такого типа встречи нет">
            Возможно, ссылка устарела. Выберите тип встречи из списка.
          </Alert>
        )}

        {state.status === 'error' && (
          <Alert color="red" title="Не удалось загрузить свободные слоты">
            Обновите страницу или попробуйте позже.
          </Alert>
        )}

        {state.status === 'ready' && booking && (
          <Alert color="green" title="Вы записаны" role="status">
            <Stack gap={4}>
              <Text>{booking.eventTypeTitle}</Text>
              <Text>
                {formatDay(dayKey(booking.startAt))}, {formatTime(booking.startAt)}–{formatTime(booking.endAt)} (
                {OWNER_TIME_ZONE_LABEL})
              </Text>
              <Text size="sm" c="dimmed">
                Запись оформлена на {booking.guestName}, {booking.guestEmail}.
              </Text>
              {booking.topic && (
                <Text size="sm" style={{ whiteSpace: 'pre-wrap' }}>
                  Тема разговора: {booking.topic}
                </Text>
              )}
            </Stack>
          </Alert>
        )}

        {state.status === 'ready' && !booking && (
          <>
            <Stack gap={4}>
              <Group gap="sm">
                <Title order={2} size="h3">
                  {state.eventType.title}
                </Title>
                <Badge variant="light" size="lg">
                  {formatDuration(state.eventType.durationMinutes)}
                </Badge>
              </Group>
              {state.eventType.description && <Text c="dimmed">{state.eventType.description}</Text>}
            </Stack>

            <Title order={3} size="h4">
              Выберите день и время
            </Title>

            {slotNotice && (
              <Alert color="yellow" role="alert">
                {slotNotice}
              </Alert>
            )}

            <SlotPicker
              days={days}
              slotsByDay={slotsByDay}
              selectedDay={day}
              onSelectDay={(next) => {
                setSelectedDay(next)
                setSelectedSlot(null)
              }}
              selectedSlot={selectedSlot}
              onSelectSlot={(slot) => {
                setSelectedSlot(slot)
                setSlotNotice(null)
              }}
            />

            {selectedSlot && (
              <Stack gap="sm">
                <Text>
                  Выбрано время: {formatDay(dayKey(selectedSlot.startAt))}, {formatTime(selectedSlot.startAt)}–
                  {formatTime(selectedSlot.endAt)}.
                </Text>
                <BookingForm
                  key={selectedSlot.startAt}
                  eventType={state.eventType}
                  slot={selectedSlot}
                  onBooked={setBooking}
                  onSlotLost={handleSlotLost}
                />
              </Stack>
            )}
          </>
        )}

        <Anchor component={Link} to="/book">
          К списку типов встреч
        </Anchor>
      </Stack>
    </Container>
  )
}
