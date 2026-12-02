import { expect, test } from '@playwright/test'
import { seed } from './helpers'

test.beforeEach(async ({ page }) => {
  await seed(page, [])
})

test('cada apresentador dá o palpite e o vencedor fecha o placar', async ({ page }) => {
  await page.goto('/#/bolao?ano=2026')
  await expect(page.getByRole('heading', { name: 'Bolão' })).toBeVisible()
  const goty = page.getByRole('region', { name: 'Jogo do Ano' })

  // André (modo padrão de quem edita) escolhe GTA VI.
  await goty.getByRole('button', { name: /^Grand Theft Auto VI/ }).click()
  await expect(goty.getByRole('button', { name: /^Grand Theft Auto VI/ })).toHaveAttribute('aria-pressed', 'true')

  // Jota escolhe Resident Evil Requiem.
  await page.getByRole('radio', { name: 'Jota' }).click()
  await goty.getByRole('button', { name: /^Resident Evil Requiem/ }).click()

  // Resultado: GTA VI vence. André passa a liderar com 1 acerto.
  await page.getByRole('radio', { name: 'Vencedor' }).click()
  await goty.getByRole('button', { name: /^Grand Theft Auto VI/ }).click()
  await expect(goty.getByText('Vencedor', { exact: true })).toBeVisible()
  await expect(page.getByLabel('Na frente')).toBeVisible()

  const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('falha:awards')!)['2026'])
  expect(stored.picks.andre['game-of-the-year']).toBe('grand-theft-auto-vi')
  expect(stored.picks.jota['game-of-the-year']).toBe('resident-evil-requiem')
  expect(stored.winners['game-of-the-year']).toBe('grand-theft-auto-vi')
})

test('o público vota e vê a porcentagem', async ({ page }) => {
  await page.goto('/#/bolao?ano=2026')
  await page.getByRole('radio', { name: 'Meu voto' }).click()
  const goty = page.getByRole('region', { name: 'Jogo do Ano' })
  await goty.getByRole('button', { name: /^Control Resonant/ }).click()
  await expect(goty.getByText('1 voto do público')).toBeVisible()
  await expect(goty.getByText('100%')).toBeVisible()
})

test('ano sem indicados mostra aviso', async ({ page }) => {
  await page.goto('/#/bolao?ano=2031')
  await expect(page.getByText('Indicados de 2031 ainda não chegaram')).toBeVisible()
})
