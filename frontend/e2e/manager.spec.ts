import { test, expect } from '@playwright/test'
import { login } from './helpers'

test('Менеджер просматривает заказ и изменяет его статус', async ({ page }) => {
  const password = process.env.E2E_MANAGER_PASSWORD

  if (!password) {
    throw new Error('Укажите E2E_MANAGER_PASSWORD')
  }

  await login(page, 'manager1', password)

  await page.getByRole('link', {
    name: 'Управление заказами',
    exact: true,
  }).click()

  await expect(
    page.getByRole('heading', {
      name: 'Управление заказами',
      exact: true,
    }),
  ).toBeVisible()

  await page.getByLabel('Статус заказа')
    .selectOption('new')

  const order = page.locator('.manager-order-card').first()

  await expect(order).toBeVisible()

  await order.getByRole('button', {
    name: 'Показать товары',
  }).click()

  await expect(
    order.locator('.manager-items'),
  ).toBeVisible()

  await order.getByRole('link', {
    name: 'Подробнее →',
  }).click()

  await expect(page).toHaveURL(/\/manager\/orders\/\d+$/)

  await page.getByRole('button', {
    name: 'Изменить статус',
    exact: true,
  }).click()

  const modal = page.getByRole('dialog')

  await expect(modal).toBeVisible()

  await modal.getByRole('button', {
    name: 'Отмена',
    exact: true,
  }).click()

  await expect(modal).not.toBeVisible()

  await page.getByRole('button', {
    name: 'Изменить статус',
    exact: true,
  }).click()

  await modal.getByLabel('Новый статус')
    .selectOption('confirmed')

  const comment = 'Заказ подтверждён тестом Playwright'

  await modal.getByPlaceholder('Причина изменения статуса')
    .fill(comment)

  await modal.getByRole('button', {
    name: 'Сохранить',
    exact: true,
  }).click()

  await expect(modal).not.toBeVisible()

  await expect(
    page.locator('.manager-heading .manager-status'),
  ).toHaveClass(/status-confirmed/)

  await expect(
    page.locator('.manager-history').getByText(comment),
  ).toBeVisible()

  await page.reload()

  await expect(
    page.locator('.manager-heading .manager-status'),
  ).toHaveClass(/status-confirmed/)
})
