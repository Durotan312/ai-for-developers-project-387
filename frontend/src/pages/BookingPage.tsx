import { Anchor, Button, Container, Stack, Title } from '@mantine/core'
import { Link } from 'react-router'
import { EventTypesSection } from '../components/EventTypesSection.tsx'
import { useEventTypes } from '../lib/useEventTypes.ts'

export function BookingPage() {
  const { state } = useEventTypes()

  return (
    <Container size="sm" py={80}>
      <Stack gap="lg">
        <Title order={1}>Запись на звонок</Title>
        <Title order={2} size="h3">
          Выберите тип встречи
        </Title>

        <EventTypesSection
          state={state}
          emptyText="Владелец пока не добавил ни одного типа встречи."
          renderAction={(eventType) => (
            <Button component={Link} to={`/book/${eventType.id}`} aria-label={`Выбрать: ${eventType.title}`}>
              Выбрать
            </Button>
          )}
        />

        <Anchor component={Link} to="/">
          Вернуться на главную
        </Anchor>
      </Stack>
    </Container>
  )
}
