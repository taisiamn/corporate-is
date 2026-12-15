import { test, expect } from '@playwright/test'
import { login } from './helpers'

test('Гостевая корзина объединяется после входа и оформляется заказ', async ({ page }) => {
  const password = process.env.E2E_CUSTOMER_PASSWORD

  if (!password) {
    throw new Error('Укажите E2E_CUSTOMER_PASSWORD')
  }

  await page.goto('/')

  const addButton = page.getByRole('button', {
    name: 'В корзину',
    exact: true,
  }).filter({ visible: true }).first()

  await expect(addButton).toBeEnabled()
  await addButton.click()

  await expect(
    page.locator('.cart-badge'),
  ).toHaveText('1')

  await page.locator('.header-cart').click()

  await expect(
    page.locator('.cart-item'),
  ).toHaveCount(1)

  const productName = await page
    .locator('.cart-item-info a')
    .first()
    .innerText()

  await page.reload()

  await expect(
    page.locator('.cart-item-info a'),
  ).toHaveText(productName)

  await login(page, 'customer1', password)

  await page.locator('.header-cart').click()

  await expect(
    page.locator('.cart-item-info a').filter({
      hasText: productName,
    }),
  ).toBeVisible()

  await expect.poll(async () => {
    return page.evaluate(() =>
      localStorage.getItem('techstore_guest_cart'),
    )
  }).toBeNull()

  await page.getByRole('link', {
    name: 'Оформить заказ',
    exact: true,
  }).click()

  await expect(
    page.getByRole('heading', {
      name: 'Оформление заказа',
      exact: true,
    }),
  ).toBeVisible()

  await page.getByLabel('ФИО получателя')
    .fill('Тестовый Покупатель')

  await page.getByLabel('Телефон')
    .fill('+79991234567')

  await page.getByLabel('Электронная почта')
    .fill('customer1@example.com')

  await page.getByLabel('Самовывоз — бесплатно')
    .check()

  await page.getByRole('button', {
    name: 'Подтвердить заказ',
    exact: true,
  }).click()

  await expect(
    page.getByRole('heading', {
      name: 'Заказ успешно оформлен!',
    }),
  ).toBeVisible()

  await expect(
    page.locator('.cart-badge'),
  ).toHaveText('0')

  await page.getByRole('link', {
    name: 'Посмотреть заказ',
    exact: true,
  }).click()

  await expect(page).toHaveURL(/\/orders\/\d+$/)
})
