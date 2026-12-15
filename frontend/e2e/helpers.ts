import { expect, type Page } from '@playwright/test'

export async function login(
  page: Page,
  username: string,
  password: string,
) {
  await page.goto('/login')

  await page.getByPlaceholder('Введите логин').fill(username)

  await page.getByPlaceholder('Введите пароль').fill(password)

  await page.getByRole('button', {
    name: 'Войти',
    exact: true,
  }).click()

  await expect(
    page.locator('.header-user'),
  ).toHaveText(username)
}
