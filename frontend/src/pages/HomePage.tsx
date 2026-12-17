import { Button, Container, List, Stack, Text, ThemeIcon, Title } from '@mantine/core'
import { Link } from 'react-router'

const steps = [
  'Выберите тип встречи: у каждого своя длительность.',
  'Выберите день и свободный слот в ближайшие 14 дней.',
  'Оставьте имя и email, и запись появится у владельца.',
]

export function HomePage() {
  return (
    <Container size="sm" py={80}>
      <Stack gap="lg">
        <Title order={1}>Запись на звонок</Title>
        <Text size="lg" c="dimmed">
          Выберите удобное время для звонка. Регистрация не нужна: одно и то же время нельзя занять дважды, поэтому
          выбранный слот остаётся за вами.
        </Text>
        <List
          spacing="sm"
          type="ordered"
          icon={null}
          aria-label="Как записаться"
        >
          {steps.map((step, index) => (
            <List.Item
              key={step}
              icon={
                <ThemeIcon radius="xl" size={28} aria-hidden>
                  {index + 1}
                </ThemeIcon>
              }
            >
              {step}
            </List.Item>
          ))}
        </List>
        <div>
          <Button component={Link} to="/book" size="md">
            Записаться на звонок
          </Button>
        </div>
      </Stack>
    </Container>
  )
}
