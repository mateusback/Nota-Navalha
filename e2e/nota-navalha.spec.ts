import { expect, test } from '@playwright/test'
import { GAME_ID, game, seed, stored } from './helpers'

test.beforeEach(async ({ page }) => {
  await seed(page, [game({ ratings: { andre: { x: 0.85, y: 0.25 } } })])
})

test('abre na escolha do jogo e o card leva ao gráfico, com as fotos para arrastar', async ({ page }) => {
  await page.goto('/#/nota-navalha')
  const picker = page.getByRole('region', { name: 'Escolher jogo' })
  await expect(picker).toBeVisible()
  await picker.getByRole('link', { name: /^Hollow Knight, média C9/ }).click()
  await expect(page).toHaveURL(new RegExp(`nota-navalha/${GAME_ID}`))
  await expect(page.getByRole('heading', { name: 'Hollow Knight' })).toBeVisible()
  await expect(page.getByRole('button', { name: /Jota: arraste para o gráfico/ })).toBeVisible()
  await expect(page.getByRole('button', { name: /André: nota C9/ })).toBeVisible()
})

test('arrastar a foto do trilho para o gráfico salva a nota onde ela foi solta', async ({ page, isMobile }) => {
  test.skip(isMobile, 'arraste com mouse; no celular o toque é coberto pelo teste manual')
  await page.goto(`/#/nota-navalha/${GAME_ID}`)
  const sticker = page.getByRole('button', { name: /Jota: arraste para o gráfico/ })
  const board = page.getByRole('region', { name: /Nota Navalha deste jogo/ })
  await sticker.scrollIntoViewIfNeeded()
  const from = (await sticker.boundingBox())!
  const box = (await board.boundingBox())!

  await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2)
  await page.mouse.down()
  await page.mouse.move(from.x, from.y + 10, { steps: 4 })
  // Middle of cell B7: column 7 (x 0.6–0.7), row B (y 0.1–0.2).
  await page.mouse.move(box.x + box.width * 0.65, box.y + box.height * 0.15, { steps: 15 })
  await page.mouse.up()

  await expect(page.getByRole('button', { name: /Jota: nota B7/ })).toBeVisible()
  const saved = await stored(page)
  expect(saved.ratings.jota.x).toBeCloseTo(0.65, 1)
  expect(saved.ratings.jota.y).toBeCloseTo(0.15, 1)
})

test('setas do teclado mudam a nota da foto focada', async ({ page, isMobile }) => {
  test.skip(isMobile, 'teclado')
  await page.goto(`/#/nota-navalha/${GAME_ID}`)
  await page.getByRole('button', { name: /André: nota C9/ }).focus()
  await page.keyboard.press('ArrowUp')
  await expect(page.getByRole('button', { name: /André: nota B9/ })).toBeVisible()
  await page.keyboard.press('Delete')
  await expect(page.getByRole('button', { name: /André: arraste para o gráfico/ })).toBeVisible()
  expect((await stored(page)).ratings.andre).toBeUndefined()
})

test('visitante vota clicando no gráfico e vê o "?" da nota mais votada', async ({ page }) => {
  await page.goto(`/#/nota-navalha/${GAME_ID}`)
  const board = page.getByRole('region', { name: /Nota Navalha deste jogo/ })
  const box = (await board.boundingBox())!
  // Locator clicks scroll the spot into view first.
  await board.click({ position: { x: box.width * 0.15, y: box.height * 0.85 } })
  await expect(page.getByText(/Seu voto: I2/)).toBeVisible()
  await expect(page.getByRole('img', { name: /Público: I2/ })).toBeVisible()
  await page.getByRole('button', { name: 'Remover meu voto' }).click()
  await expect(page.getByText('Nenhum voto do público ainda')).toBeVisible()
})

test('fotos na mesma casa ficam menores, lado a lado, sem se cobrir', async ({ page }) => {
  await seed(page, [game({ ratings: { andre: { x: 0.81, y: 0.21 }, falha: { x: 0.88, y: 0.28 } } })])
  await page.goto('/#/nota-navalha/' + GAME_ID)
  const a = await page.getByRole('button', { name: /^André: nota C9/ }).boundingBox()
  const b = await page.getByRole('button', { name: /^Back: nota C9/ }).boundingBox()
  expect(a && b).toBeTruthy()
  // Side by side: no horizontal overlap.
  expect(a!.x + a!.width).toBeLessThanOrEqual(b!.x + 1)
})
