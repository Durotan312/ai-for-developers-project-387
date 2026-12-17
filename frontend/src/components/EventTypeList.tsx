import { Badge, Card, Group, Stack, Text } from '@mantine/core'
import type { ReactNode } from 'react'
import type { EventType } from '../api/generated'
import { formatDuration } from '../lib/format.ts'

interface EventTypeListProps {
  eventTypes: EventType[]
  /** Действие в карточке: например, кнопка выбора на странице записи. */
  renderAction?: (eventType: EventType) => ReactNode
}

export function EventTypeList({ eventTypes, renderAction }: EventTypeListProps) {
  return (
    <Stack gap="sm" component="ul" aria-label="Типы встреч" p={0} m={0} style={{ listStyle: 'none' }}>
      {eventTypes.map((eventType) => (
        <Card key={eventType.id} component="li" withBorder padding="md" radius="md">
          <Group justify="space-between" align="flex-start" wrap="nowrap">
            <Stack gap={4}>
              <Text fw={600}>{eventType.title}</Text>
              {eventType.description && (
                <Text size="sm" c="dimmed">
                  {eventType.description}
                </Text>
              )}
            </Stack>
            <Group gap="sm" wrap="nowrap">
              <Badge variant="light" size="lg">
                {formatDuration(eventType.durationMinutes)}
              </Badge>
              {renderAction?.(eventType)}
            </Group>
          </Group>
        </Card>
      ))}
    </Stack>
  )
}
