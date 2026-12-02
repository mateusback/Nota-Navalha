import { expect, test } from '@playwright/test'
import { game, GAME_ID, seed, stored } from './helpers'

test.beforeEach(async ({ page }) => {
  await seed(page, [
    game({ lists: { andre: { favorite: true, shelf: 'completed' }, jota: { shelf: 'wishlist' } } }),
    game({ id: 'e2e00000-0000-4000-8000-000000000002', title: 'Sifu', lists: { jota: { shelf: 'backlog' } } }),
  ])
})

test('cada pessoa tem as suas listas', async ({ page }) => {
  await page.goto('/#/biblioteca')
  // André, Favoritos (padrão)
  await expect(page.getByRole('heading', { name: 'Hollow Knight' })).toBeVisible()
  await page.getByRole('tab', { name: /Zerados/ }).click()
  await expect(page.getByRole('heading', { name: 'Hollow Knight' })).toBeVisible()

  await page.getByRole('button', { name: 'Jota' }).click()
  await expect(page).toHaveURL(/pessoa=jota/)
  await expect(page.getByRole('heading', { name: 'Hollow Knight' })).toHaveCount(0)
  await page.getByRole('tab', { name: /Wishlist/ }).click()
  await expect(page.getByRole('heading', { name: 'Hollow Knight' })).toBeVisible()
  await page.getByRole('tab', { name: /Backlog/ }).click()
  await expect(page.getByRole('heading', { name: 'Sifu' })).toBeVisible()
})

test('mover de estante muda só a lista daquela pessoa', async ({ page }) => {
  await page.goto('/#/biblioteca?pessoa=jota&lista=wishlist')
  await page.getByLabel('Estante de Jota para Hollow Knight').selectOption('completed')
  await expect(page.getByRole('heading', { name: 'Hollow Knight' })).toHaveCount(0)
  const lists = (await stored(page, GAME_ID)).lists
  expect(lists.jota).toEqual({ shelf: 'completed' })
  expect(lists.andre).toEqual({ favorite: true, shelf: 'completed' })
})
