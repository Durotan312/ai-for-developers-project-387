import { expect, test } from '@playwright/test'

test('владелец создаёт тип встречи, гость записывается, занятое время отклоняется', async ({ browser, page }) => {
  // Владелец создаёт тип встречи.
  await page.goto('/owner')
  const typeForm = page.getByRole('form', { name: 'Новый тип встречи' })
  await typeForm.getByLabel('Идентификатор').fill('e2e-demo')
  await typeForm.getByLabel('Название').fill('Демо продукта')
  await typeForm.getByLabel('Описание').fill('Показываем продукт и отвечаем на вопросы')
  await typeForm.getByLabel('Длительность, минут').fill('45')
  await typeForm.getByRole('button', { name: 'Создать тип встречи' }).click()
  await expect(page.getByRole('list', { name: 'Типы встреч' }).getByText('Демо продукта')).toBeVisible()
  await expect(page.getByText('Предстоящих записей пока нет.')).toBeVisible()

  // Гость идёт с главной страницы на страницу записи и выбирает тип встречи.
  await page.goto('/')
  await page.getByRole('link', { name: 'Записаться на звонок' }).click()
  await page.getByRole('link', { name: 'Выбрать: Демо продукта' }).click()
  await expect(page.getByRole('heading', { name: 'Демо продукта' })).toBeVisible()

  // Последний день окна записи: его слоты точно ещё не прошли.
  const days = page.getByRole('group', { name: 'Дни окна записи' }).getByRole('button')
  await expect(days).toHaveCount(14)
  await days.last().click()
  const firstSlot = page.getByRole('group', { name: 'Свободные слоты' }).getByRole('button').first()
  const slotTime = (await firstSlot.textContent()) ?? ''
  expect(slotTime).toBe('09:00')

  // Второй гость открывает тот же день до того, как первый записался.
  const secondContext = await browser.newContext()
  const secondPage = await secondContext.newPage()
  await secondPage.goto('/book/e2e-demo')
  await secondPage.getByRole('group', { name: 'Дни окна записи' }).getByRole('button').last().click()
  await secondPage.getByRole('group', { name: 'Свободные слоты' }).getByRole('button', { name: slotTime }).click()

  // Первый гость записывается и видит подтверждение.
  await firstSlot.click()
  const bookingForm = page.getByRole('form', { name: 'Данные для записи' })
  await bookingForm.getByLabel('Имя').fill('Айгерим')
  await bookingForm.getByLabel('Email').fill('aigerim@example.com')
  await bookingForm.getByLabel('Тема разговора').fill('Обсудить найм\nи бюджет')
  await bookingForm.getByRole('button', { name: `Записаться на ${slotTime}` }).click()
  const confirmation = page.getByRole('status')
  await expect(confirmation).toContainText('Вы записаны')
  await expect(confirmation).toContainText('Демо продукта')
  await expect(confirmation).toContainText('09:00–09:45')
  await expect(confirmation).toContainText('Тема разговора: Обсудить найм')
  await expect(confirmation).toContainText('и бюджет')

  // Второй гость пытается занять то же время и видит понятное сообщение о конфликте.
  const secondForm = secondPage.getByRole('form', { name: 'Данные для записи' })
  await secondForm.getByLabel('Имя').fill('Данияр')
  await secondForm.getByLabel('Email').fill('daniyar@example.com')
  await secondForm.getByRole('button', { name: `Записаться на ${slotTime}` }).click()
  await expect(secondPage.getByRole('alert')).toContainText('Это время только что заняли')
  // Занятое время больше не предлагается: 45 минут с 09:00 закрывают старты 09:00 и 09:30.
  const freeSlots = secondPage.getByRole('group', { name: 'Свободные слоты' })
  await expect(freeSlots.getByRole('button', { name: '09:00' })).toHaveCount(0)
  await expect(freeSlots.getByRole('button', { name: '09:30' })).toHaveCount(0)
  await expect(freeSlots.getByRole('button', { name: '10:00' })).toBeVisible()
  await secondContext.close()

  // Другой тип встречи на то же время тоже не предлагается.
  await page.goto('/book/intro')
  await page.getByRole('group', { name: 'Дни окна записи' }).getByRole('button').last().click()
  await expect(page.getByRole('group', { name: 'Свободные слоты' }).getByRole('button', { name: '10:00' })).toBeVisible()
  await expect(page.getByRole('group', { name: 'Свободные слоты' }).getByRole('button', { name: '09:00' })).toHaveCount(0)

  // Владелец видит запись в своём списке.
  await page.goto('/owner')
  const bookings = page.getByRole('list', { name: 'Предстоящие записи' }).getByRole('listitem')
  await expect(bookings).toHaveCount(1)
  await expect(bookings.first()).toContainText('09:00–09:45')
  await expect(bookings.first()).toContainText('Демо продукта')
  await expect(bookings.first()).toContainText('Айгерим')
  await expect(bookings.first()).toContainText('aigerim@example.com')
  await expect(bookings.first()).toContainText('Тема разговора: Обсудить найм')
  await expect(bookings.first()).toContainText('и бюджет')
})
