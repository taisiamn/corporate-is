import { test, expect } from '@playwright/test'
import { login } from './helpers'

test('Покупатель входит в аккаунт и выходит из него', async ({ page }) => {
  const password = process.env.E2E_CUSTOMER_PASSWORD

  if (!password) {
    throw new Error('Укажите E2E_CUSTOMER_PASSWORD')
  }

  await login(page, 'customer1', password)

  await page.reload()

  await expect(
    page.locator('.header-user'),
  ).toHaveText('customer1')

  await page.getByRole('link', {
    name: 'Мои заказы',
    exact: true,
  }).click()

  await expect(
    page.getByRole('heading', {
      name: 'Личный кабинет',
    }),
  ).toBeVisible()

  await expect(
    page.locator('.profile-role'),
  ).toHaveText('Покупатель')

  await page.getByRole('button', {
    name: 'Выйти',
    exact: true,
  }).click()

  await expect(
    page.getByRole('link', {
      name: 'Войти',
      exact: true,
    }),
  ).toBeVisible()

  await expect(
    page.locator('.header-user'),
  ).toHaveCount(0)

  const tokens = await page.evaluate(() => ({
    access: localStorage.getItem('techstore_access'),
    refresh: localStorage.getItem('techstore_refresh'),
  }))

  expect(tokens.access).toBeNull()
  expect(tokens.refresh).toBeNull()
})
