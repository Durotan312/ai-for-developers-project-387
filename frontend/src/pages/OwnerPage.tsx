import { Container, Stack, Title } from '@mantine/core'
import { BookingsSection } from '../components/BookingsSection.tsx'
import { EventTypeForm } from '../components/EventTypeForm.tsx'
import { EventTypesSection } from '../components/EventTypesSection.tsx'
import { useEventTypes } from '../lib/useEventTypes.ts'

export function OwnerPage() {
  const { state, add } = useEventTypes()

  return (
    <Container size="sm" py={80}>
      <Stack gap="xl">
        <Title order={1}>Страница владельца</Title>

        <Stack gap="md">
          <Title order={2} size="h3">
            Предстоящие записи
          </Title>
          <BookingsSection />
        </Stack>

        <Stack gap="md">
          <Title order={2} size="h3">
            Типы встреч
          </Title>
          <EventTypesSection state={state} emptyText="Типов встреч пока нет. Создайте первый ниже." />
        </Stack>

        <Stack gap="md">
          <Title order={2} size="h3">
            Новый тип встречи
          </Title>
          <EventTypeForm onCreated={add} />
        </Stack>
      </Stack>
    </Container>
  )
}
