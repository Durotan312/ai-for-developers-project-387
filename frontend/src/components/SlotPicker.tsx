import { Button, Group, Stack, Text } from '@mantine/core'
import type { Slot } from '../api/generated'
import { formatDay, formatTime, OWNER_TIME_ZONE_LABEL } from '../lib/time.ts'

interface SlotPickerProps {
  days: string[]
  slotsByDay: Map<string, Slot[]>
  selectedDay: string
  onSelectDay: (day: string) => void
  selectedSlot: Slot | null
  onSelectSlot: (slot: Slot) => void
}

export function SlotPicker({ days, slotsByDay, selectedDay, onSelectDay, selectedSlot, onSelectSlot }: SlotPickerProps) {
  const slots = slotsByDay.get(selectedDay) ?? []

  return (
    <Stack gap="md">
      <Group gap="xs" role="group" aria-label="Дни окна записи">
          {days.map((day) => {
            const hasSlots = (slotsByDay.get(day)?.length ?? 0) > 0

            return (
              <Button
                key={day}
                variant={day === selectedDay ? 'filled' : 'default'}
                c={hasSlots || day === selectedDay ? undefined : 'dimmed'}
                aria-pressed={day === selectedDay}
                onClick={() => onSelectDay(day)}
              >
                {formatDay(day)}
              </Button>
            )
          })}
      </Group>

      <Text size="sm" c="dimmed">
        Время указано по часам владельца ({OWNER_TIME_ZONE_LABEL}).
      </Text>

      {slots.length === 0 ? (
        <Text>На этот день свободных слотов нет. Выберите другой день.</Text>
      ) : (
        <Group gap="xs" role="group" aria-label="Свободные слоты">
          {slots.map((slot) => (
            <Button
              key={slot.startAt}
              variant={slot.startAt === selectedSlot?.startAt ? 'filled' : 'light'}
              aria-pressed={slot.startAt === selectedSlot?.startAt}
              onClick={() => onSelectSlot(slot)}
            >
              {formatTime(slot.startAt)}
            </Button>
          ))}
        </Group>
      )}
    </Stack>
  )
}
