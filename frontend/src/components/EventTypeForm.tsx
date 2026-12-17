import { Alert, Button, NumberInput, Stack, Textarea, TextInput } from '@mantine/core'
import { type FormEvent, useState } from 'react'
import { createEventType, type EventType } from '../api/generated'

interface EventTypeFormProps {
  onCreated: (eventType: EventType) => void
}

const emptyForm = { id: '', title: '', description: '', durationMinutes: 30 as number | string }

export function EventTypeForm({ onCreated }: EventTypeFormProps) {
  const [form, setForm] = useState(emptyForm)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setSubmitting(true)
    setFieldErrors({})
    setFormError(null)

    try {
      const { data, error } = await createEventType({
        body: {
          id: form.id.trim(),
          title: form.title.trim(),
          description: form.description.trim(),
          durationMinutes: Number(form.durationMinutes),
        },
      })

      if (data) {
        setForm(emptyForm)
        onCreated(data)
      } else if (error?.fields) {
        setFieldErrors(error.fields)
      } else {
        setFormError(error?.message ?? 'Не удалось создать тип встречи.')
      }
    } catch {
      setFormError('Не удалось создать тип встречи. Попробуйте ещё раз.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} aria-label="Новый тип встречи" noValidate>
      <Stack gap="sm">
        <TextInput
          label="Идентификатор"
          description="Латинские буквы, цифры и дефис, например intro-call"
          value={form.id}
          onChange={(event) => setForm({ ...form, id: event.currentTarget.value })}
          error={fieldErrors.id}
          required
        />
        <TextInput
          label="Название"
          value={form.title}
          onChange={(event) => setForm({ ...form, title: event.currentTarget.value })}
          error={fieldErrors.title}
          required
        />
        <Textarea
          label="Описание"
          value={form.description}
          onChange={(event) => setForm({ ...form, description: event.currentTarget.value })}
          error={fieldErrors.description}
          autosize
          minRows={2}
        />
        <NumberInput
          label="Длительность, минут"
          description="От 15 до 240, кратно 15"
          value={form.durationMinutes}
          onChange={(value) => setForm({ ...form, durationMinutes: value })}
          error={fieldErrors.durationMinutes}
          min={15}
          max={240}
          step={15}
          required
        />
        {formError && (
          <Alert color="red" role="alert">
            {formError}
          </Alert>
        )}
        <div>
          <Button type="submit" loading={submitting}>
            Создать тип встречи
          </Button>
        </div>
      </Stack>
    </form>
  )
}
