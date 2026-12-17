import { Alert, Button, Stack, Textarea, TextInput } from '@mantine/core'
import { type FormEvent, useState } from 'react'
import { type Booking, createBooking, type EventType, type Slot } from '../api/generated'
import { formatTime } from '../lib/time.ts'

interface BookingFormProps {
  eventType: EventType
  slot: Slot
  onBooked: (booking: Booking) => void
  /** Выбранное время больше не подходит: его заняли или оно вышло из окна записи. */
  onSlotLost: (message: string) => void
}

export function BookingForm({ eventType, slot, onBooked, onSlotLost }: BookingFormProps) {
  const [guestName, setGuestName] = useState('')
  const [guestEmail, setGuestEmail] = useState('')
  const [topic, setTopic] = useState('')
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setSubmitting(true)
    setFieldErrors({})
    setFormError(null)

    try {
      const { data, error } = await createBooking({
        body: {
          eventTypeId: eventType.id,
          startAt: slot.startAt,
          guestName: guestName.trim(),
          guestEmail: guestEmail.trim(),
          topic: topic.trim() === '' ? undefined : topic,
        },
      })

      if (data) {
        onBooked(data)
      } else if (error?.code === 'slot_taken') {
        onSlotLost('Это время только что заняли. Выберите другой слот.')
      } else if (error?.code === 'slot_unavailable') {
        onSlotLost('На это время уже нельзя записаться. Выберите другой слот.')
      } else if (error?.fields) {
        setFieldErrors(error.fields)
      } else {
        setFormError(error?.message ?? 'Не удалось создать запись.')
      }
    } catch {
      setFormError('Не удалось создать запись. Попробуйте ещё раз.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} aria-label="Данные для записи" noValidate>
      <Stack gap="sm">
        <TextInput
          label="Имя"
          value={guestName}
          onChange={(event) => setGuestName(event.currentTarget.value)}
          error={fieldErrors.guestName}
          autoComplete="name"
          required
        />
        <TextInput
          label="Email"
          type="email"
          value={guestEmail}
          onChange={(event) => setGuestEmail(event.currentTarget.value)}
          error={fieldErrors.guestEmail}
          autoComplete="email"
          required
        />
        <Textarea
          label="Тема разговора"
          description="Необязательно. Коротко: что хотите обсудить, до 500 символов."
          value={topic}
          onChange={(event) => setTopic(event.currentTarget.value)}
          error={fieldErrors.topic}
          autosize
          minRows={3}
        />
        {formError && (
          <Alert color="red" role="alert">
            {formError}
          </Alert>
        )}
        <div>
          <Button type="submit" loading={submitting}>
            Записаться на {formatTime(slot.startAt)}
          </Button>
        </div>
      </Stack>
    </form>
  )
}
