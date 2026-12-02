import { expect, test } from '@playwright/test'
import { game, seed, stored } from './helpers'

const year = new Date().getFullYear()

test.beforeEach(async ({ page }) => {
  await seed(page, [
    game({ title: 'Jusant', status: 'playing', promise: { year, member: 'jota', pick: 'recommended', recommendedBy: 'andre' } }),
  ])
})

test('mostra uma coluna por apresentador, com as vagas que faltam', async ({ page }) => {
  await page.goto('/#/promessas')
  for (const name of ['André', 'Jota', 'Back']) {
    await expect(page.getByRole('region', { name: `Promessas de ${name}` })).toBeVisible()
  }
  const jota = page.getByRole('region', { name: 'Promessas de Jota' })
  await expect(jota.getByText('Jusant').first()).toBeVisible()
  await expect(jota.getByText('Recomendação de Back')).toBeVisible()
  await expect(jota.getByText('Escolha do dado')).toBeVisible()
})

test('o status muda direto no cartão e conta como cumprida', async ({ page }) => {
  await page.goto('/#/promessas')
  await page.getByLabel('Status de Jusant').selectOption('completed')
  await expect(page.getByText('Cumprida', { exact: true })).toBeVisible()
  await expect(page.getByRole('region', { name: 'Promessas de Jota' }).getByText('1/1 cumprida')).toBeVisible()
  expect((await stored(page)).status).toBe('completed')
})

test('a vaga vazia abre a busca já preenchida para a promessa', async ({ page }) => {
  await page.goto('/#/promessas')
  await page.getByRole('region', { name: 'Promessas de Jota' }).getByRole('button', { name: /Escolha do dado/ }).click()
  await expect(page.getByRole('dialog')).toBeVisible()
})
