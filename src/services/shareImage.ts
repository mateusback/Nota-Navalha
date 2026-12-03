import wordmarkSrc from '@/assets/brand/falha-wordmark.webp'
import concreteSrc from '@/assets/textures/concrete-noise.webp'
import forestSrc from '@/assets/textures/forest-noise.webp'
import { BOARD_AXES, BOARD_SIZE } from '@/data/board'
import { getMember } from '@/data/members'
import { formatGrade } from '@/lib/grade'
import { resizeImage } from '@/lib/image'
import { layoutStickers } from '@/lib/stickers'
import { getGrade } from '@/lib/stats'
import { QUALITY_LETTERS, type Game } from '@/types'

/** Instagram portrait (4:5). */
export const SHARE_SIZE = { width: 1080, height: 1350 } as const

/** Same faces as the site: Oswald for every label, Bodoni for the fallback cover. */
const DISPLAY = '"Oswald Variable", "Bebas Neue", "Arial Narrow", sans-serif'
const SERIF = '"Bodoni Moda Variable", "Didot", Georgia, serif'
/** Grey concrete of the Nota Navalha posts, or the green of the "Promessas" artwork. */
const THEMES = {
  grey: {
    noise: concreteSrc,
    base: '#55585a',
    glow: ['#6a6d6f', '#3e4143'],
    shade: [0.18, 0.14],
    light: [0.07, 0.06],
    plate: '#2d2f30',
    frame: '#3a3c3e',
    board: '#151617',
  },
  forest: {
    noise: forestSrc,
    base: '#0f3227',
    glow: ['#1c5541', '#0b261d'],
    shade: [0.22, 0.16],
    light: [0.05, 0.04],
    plate: '#0b1d16',
    frame: '#123a2d',
    board: '#08140f',
  },
} as const
type Theme = (typeof THEMES)[keyof typeof THEMES]
const THEME: Theme = THEMES.forest
const PLATE = THEME.plate

/** Layout of the post, after docs/reference/NotaREF*.jpg. */
const BOARD = 880
const BOARD_X = (SHARE_SIZE.width - BOARD) / 2
const BOARD_Y = 96
/** 1% of the board, the unit the on-screen board is drawn in (cqw). */
const CQ = BOARD / 100
const FRAME = 8
const BANNER_W = 550
const BANNER_PAD = 15
/** The posts' banner is wider than 16:9. */
const BANNER_RATIO = 2
const BANNER_Y = 1046

type Ctx = CanvasRenderingContext2D
type Drawable = HTMLImageElement | ImageBitmap

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = reject
    img.src = src
  })
}

/**
 * Loads a remote picture so the canvas may export it. RAWG's CDN only sends
 * CORS headers when the request carries an Origin, and the browser would
 * otherwise reuse the copy the page already loaded through a plain <img>
 * (without those headers), which taints the canvas. A fresh CORS fetch avoids it.
 */
async function loadRemote(src: string): Promise<Drawable> {
  const response = await fetch(src, { mode: 'cors', cache: 'reload' })
  if (!response.ok) throw new Error(`HTTP ${response.status}`)
  return createImageBitmap(await response.blob())
}

function setSpacing(ctx: Ctx, px: number) {
  // Supported in all evergreen browsers; ignored elsewhere.
  ;(ctx as Ctx & { letterSpacing?: string }).letterSpacing = `${px}px`
}

/** A CSS `linear-gradient(<deg>, …)` over the whole canvas. */
function cssLinear(ctx: Ctx, deg: number, stops: [number, string][]) {
  const { width: w, height: h } = SHARE_SIZE
  const a = (deg * Math.PI) / 180
  const dx = Math.sin(a)
  const dy = -Math.cos(a)
  const half = (Math.abs(w * dx) + Math.abs(h * dy)) / 2
  const g = ctx.createLinearGradient(w / 2 - dx * half, h / 2 - dy * half, w / 2 + dx * half, h / 2 + dy * half)
  for (const [at, color] of stops) g.addColorStop(at, color)
  ctx.fillStyle = g
  ctx.fillRect(0, 0, w, h)
}

/** Hard-edged band, as in `transparent 0 38%, color 38% 52%, transparent 52%`. */
function band(color: string, from: number, to: number): [number, string][] {
  return [
    [from, 'rgba(0,0,0,0)'],
    [from, color],
    [to, color],
    [to, 'rgba(0,0,0,0)'],
  ]
}

/** The mirrored FALHA wordmark, huge and tilted, centred on a box. */
function drawWordmark(ctx: Ctx, wordmark: Drawable, cx: number, cy: number, width: number, alpha: number) {
  const height = (width * wordmark.height) / wordmark.width
  ctx.save()
  ctx.globalAlpha = alpha
  ctx.translate(cx, cy)
  ctx.rotate((-18 * Math.PI) / 180)
  ctx.drawImage(wordmark, -width / 2, -height / 2, width, height)
  ctx.restore()
}

/** Grey concrete of the posts (same recipe as the `.concrete` class). */
function drawConcrete(ctx: Ctx, noise: Drawable, wordmark: Drawable) {
  const { width: w, height: h } = SHARE_SIZE
  ctx.fillStyle = THEME.base
  ctx.fillRect(0, 0, w, h)

  const radial = ctx.createRadialGradient(w * 0.3, h * 0.2, 0, w * 0.3, h * 0.2, Math.hypot(w, h) * 0.85)
  radial.addColorStop(0, THEME.glow[0])
  radial.addColorStop(1, THEME.glow[1])
  ctx.fillStyle = radial
  ctx.fillRect(0, 0, w, h)

  cssLinear(ctx, 161, band(`rgba(255,255,255,${THEME.light[1]})`, 0.68, 0.83))
  cssLinear(ctx, 32, [
    ...band(`rgba(0,0,0,${THEME.shade[0]})`, 0, 0.22),
    ...band(`rgba(0,0,0,${THEME.shade[1]})`, 0.61, 0.74),
  ])
  cssLinear(ctx, 118, band(`rgba(255,255,255,${THEME.light[0]})`, 0.38, 0.52))

  ctx.save()
  ctx.globalCompositeOperation = 'overlay'
  ctx.fillStyle = ctx.createPattern(noise, 'repeat')!
  ctx.fillRect(0, 0, w, h)
  ctx.restore()

  ctx.save()
  ctx.globalCompositeOperation = 'overlay'
  drawWordmark(ctx, wordmark, w / 2, h / 2, w * 1.5, 0.4)
  // Offset passes fill the corners like the repeated letters of the posts.
  drawWordmark(ctx, wordmark, w * 0.1, h * 0.95, w * 1.3, 0.28)
  drawWordmark(ctx, wordmark, w * 0.95, h * 0.05, w * 1.3, 0.28)
  ctx.restore()
}

/** Dark plate with condensed caps, like "NOTA NAVALHA" and the axis tabs. */
function plateText(ctx: Ctx, text: string, size: number, spacing: number) {
  ctx.font = `600 ${size}px ${DISPLAY}`
  setSpacing(ctx, spacing)
  return ctx.measureText(text.toUpperCase()).width
}

function drawPosterTab(ctx: Ctx, text: string, x: number, y: number, size: number, align: 'left' | 'right' = 'left', maxWidth = Infinity) {
  const padX = size * 0.34
  const height = size * 1.35
  let label = text.toUpperCase()
  let w = plateText(ctx, label, size, size * 0.04)
  while (w + padX * 2 > maxWidth && label.length > 1) {
    label = label.slice(0, -1)
    w = ctx.measureText(`${label.trimEnd()}…`).width
    if (w + padX * 2 <= maxWidth) label = `${label.trimEnd()}…`
  }
  const left = align === 'left' ? x : x - w - padX * 2
  ctx.fillStyle = PLATE
  ctx.fillRect(left, y, w + padX * 2, height)
  ctx.fillStyle = '#fff'
  ctx.textBaseline = 'middle'
  ctx.textAlign = 'left'
  ctx.fillText(label, left + padX, y + height / 2 + size * 0.03)
  ctx.textBaseline = 'alphabetic'
}

/**
 * Axis tab: a trapezoid on the middle of a board edge, wide side against the
 * grid. Drawn upright above the edge, then turned (as the on-screen EdgeTab).
 */
function drawEdgeTab(ctx: Ctx, text: string, side: 'top' | 'bottom' | 'left' | 'right') {
  const size = 2.2 * CQ
  const label = text.toUpperCase()
  const textW = plateText(ctx, label, size, size * 0.06)
  const w = textW + size * 3
  const h = size * 1.57
  const slant = size * 0.8
  const anchor = {
    top: [BOARD_X + BOARD / 2, BOARD_Y],
    bottom: [BOARD_X + BOARD / 2, BOARD_Y + BOARD],
    left: [BOARD_X, BOARD_Y + BOARD / 2],
    right: [BOARD_X + BOARD, BOARD_Y + BOARD / 2],
  }[side]
  const turn = { top: 0, bottom: 180, left: -90, right: 90 }[side]

  ctx.save()
  ctx.translate(anchor[0], anchor[1])
  ctx.rotate((turn * Math.PI) / 180)
  ctx.fillStyle = PLATE
  ctx.beginPath()
  ctx.moveTo(-w / 2 + slant, -h)
  ctx.lineTo(w / 2 - slant, -h)
  ctx.lineTo(w / 2, 0)
  ctx.lineTo(-w / 2, 0)
  ctx.closePath()
  ctx.fill()
  ctx.translate(0, -h / 2)
  if (side === 'bottom') ctx.rotate(Math.PI)
  ctx.fillStyle = '#fff'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(label, 0, size * 0.05)
  ctx.restore()
}

function drawBoard(ctx: Ctx, wordmark: Drawable) {
  const x = BOARD_X
  const y = BOARD_Y
  const cell = BOARD / BOARD_SIZE

  // Grey frame, then the dark grid with a thin light rule inside.
  ctx.save()
  ctx.shadowColor = 'rgba(0,0,0,0.7)'
  ctx.shadowBlur = 60
  ctx.shadowOffsetY = 30
  ctx.fillStyle = THEME.frame
  ctx.fillRect(x - FRAME, y - FRAME, BOARD + FRAME * 2, BOARD + FRAME * 2)
  ctx.restore()
  ctx.fillStyle = THEME.board
  ctx.fillRect(x, y, BOARD, BOARD)

  ctx.save()
  ctx.beginPath()
  ctx.rect(x, y, BOARD, BOARD)
  ctx.clip()
  drawWordmark(ctx, wordmark, x + BOARD / 2, y + BOARD / 2, BOARD * 1.5, 0.08)
  ctx.restore()

  ctx.fillStyle = 'rgba(255,255,255,0.11)'
  for (let i = 0; i < BOARD_SIZE; i++) {
    ctx.fillRect(Math.round(x + cell * i), y, 1, BOARD)
    ctx.fillRect(x, Math.round(y + cell * i), BOARD, 1)
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.35)'
  ctx.lineWidth = 1.5
  ctx.strokeRect(x + 0.75, y + 0.75, BOARD - 1.5, BOARD - 1.5)

  // Axes
  ctx.fillStyle = 'rgba(255,255,255,0.9)'
  ctx.fillRect(x + BOARD / 2 - 1, y, 2, BOARD)
  ctx.fillRect(x, y + BOARD / 2 - 1, BOARD, 2)

  // Quality: circled letters along the vertical axis. Interest: boxed numbers.
  const gap = 1.1 * CQ
  const circle = 2.5 * CQ
  const box = 2.3 * CQ
  ctx.strokeStyle = '#fff'
  ctx.fillStyle = '#fff'
  ctx.lineWidth = 1.5
  ctx.font = `500 ${1.5 * CQ}px ${DISPLAY}`
  setSpacing(ctx, 0)
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  for (let i = 0; i < BOARD_SIZE; i++) {
    const centre = cell * (i + 0.5)
    const first = i < BOARD_SIZE / 2

    const cx = first ? x + BOARD / 2 + gap + circle / 2 : x + BOARD / 2 - gap - circle / 2
    const cy = y + centre
    ctx.beginPath()
    ctx.arc(cx, cy, circle / 2 - 0.75, 0, Math.PI * 2)
    ctx.stroke()
    ctx.fillText(QUALITY_LETTERS[i], cx, cy + 1)

    const label = String(i + 1)
    const bw = Math.max(box, ctx.measureText(label).width + 0.4 * 1.5 * CQ)
    const bx = x + centre - bw / 2
    const by = first ? y + BOARD / 2 - gap - box : y + BOARD / 2 + 1.3 * CQ
    ctx.strokeRect(bx + 0.75, by + 0.75, bw - 1.5, box - 1.5)
    ctx.fillText(label, bx + bw / 2, by + box / 2 + 1)
  }
  ctx.textBaseline = 'alphabetic'

  drawEdgeTab(ctx, BOARD_AXES.top, 'top')
  drawEdgeTab(ctx, BOARD_AXES.bottom, 'bottom')
  drawEdgeTab(ctx, BOARD_AXES.left, 'left')
  drawEdgeTab(ctx, BOARD_AXES.right, 'right')
}

/** Each host's die-cut sticker at their grade, same size and spacing as on the site. */
async function drawStickers(ctx: Ctx, game: Game) {
  for (const placed of layoutStickers(game.ratings)) {
    const member = getMember(placed.member)
    if (!member) continue
    const side = 9.5 * CQ * placed.scale
    const cx = BOARD_X + placed.display.x * BOARD
    const cy = BOARD_Y + placed.display.y * BOARD
    try {
      const img = await loadImage(member.sticker)
      ctx.save()
      ctx.shadowColor = 'rgba(0,0,0,0.55)'
      ctx.shadowBlur = 6
      ctx.shadowOffsetY = 4
      ctx.drawImage(img, cx - side / 2, cy - side / 2, side, side)
      ctx.restore()
    } catch {
      ctx.fillStyle = '#fff'
      ctx.beginPath()
      ctx.arc(cx, cy, 10, 0, Math.PI * 2)
      ctx.fill()
    }
  }
}

async function loadBanner(game: Game): Promise<Drawable | null> {
  const candidates = [game.bannerUrl, game.coverUrl].filter((u): u is string => !!u)
  for (const url of new Set(candidates)) {
    try {
      return await loadRemote(resizeImage(url, 1280)!)
    } catch {
      // Try the next picture; the typographic cover is the last resort.
    }
  }
  return null
}

/** The game's banner on a dark plate, centred under the board, as in the posts. */
async function drawBanner(ctx: Ctx, game: Game, wordmark: Drawable) {
  const innerW = BANNER_W - BANNER_PAD * 2
  const innerH = Math.round(innerW / BANNER_RATIO)
  const x = (SHARE_SIZE.width - BANNER_W) / 2
  const y = BANNER_Y
  const ix = x + BANNER_PAD
  const iy = y + BANNER_PAD

  ctx.save()
  ctx.shadowColor = 'rgba(0,0,0,0.8)'
  ctx.shadowBlur = 40
  ctx.shadowOffsetY = 20
  ctx.fillStyle = PLATE
  ctx.fillRect(x, y, BANNER_W, innerH + BANNER_PAD * 2)
  ctx.restore()

  ctx.save()
  ctx.beginPath()
  ctx.rect(ix, iy, innerW, innerH)
  ctx.clip()
  const img = await loadBanner(game)
  if (img) {
    const scale = Math.max(innerW / img.width, innerH / img.height)
    const w = img.width * scale
    const h = img.height * scale
    ctx.drawImage(img, ix + (innerW - w) / 2, iy + (innerH - h) / 2, w, h)
  } else {
    // Same fallback as the site's <Cover>: forest green, faint FALHA, the title in Bodoni.
    const g = ctx.createLinearGradient(ix, iy, ix + innerW, iy + innerH)
    g.addColorStop(0, '#0F3227')
    g.addColorStop(1, '#06130d')
    ctx.fillStyle = g
    ctx.fillRect(ix, iy, innerW, innerH)
    drawWordmark(ctx, wordmark, ix + innerW / 2, iy + innerH / 2, innerW * 1.4, 0.05)
    ctx.fillStyle = 'rgba(236,237,234,0.85)'
    ctx.font = `400 46px ${SERIF}`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(game.title, ix + innerW / 2, iy + innerH / 2, innerW - 60)
  }
  ctx.restore()

  // The game's name on a tab over the banner's corner (the "UM JOGO AÍ" tab of the posts).
  drawPosterTab(ctx, game.title, x + BANNER_W, y - 34, 25, 'right', BANNER_W)
}

/** Draws the shareable Nota Navalha post for a game and returns it as a PNG blob. */
export async function renderShareImage(game: Game): Promise<Blob> {
  const [wordmark, noise] = await Promise.all([
    loadImage(wordmarkSrc),
    loadImage(THEME.noise),
    document.fonts.load(`600 40px ${DISPLAY}`),
    document.fonts.load(`500 14px ${DISPLAY}`),
    document.fonts.load(`400 40px ${SERIF}`),
  ])

  const canvas = document.createElement('canvas')
  canvas.width = SHARE_SIZE.width
  canvas.height = SHARE_SIZE.height
  const ctx = canvas.getContext('2d')!

  drawConcrete(ctx, noise, wordmark)
  drawBoard(ctx, wordmark)
  drawPosterTab(ctx, 'Nota Navalha', 44, 28, 46)
  await drawStickers(ctx, game)
  await drawBanner(ctx, game, wordmark)

  return new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('Falha ao gerar a imagem.'))), 'image/png'),
  )
}

export function shareFileName(game: Game): string {
  const grade = getGrade(game)
  const suffix = grade ? `-${formatGrade(grade)}` : ''
  const slug = game.title.normalize('NFD').replace(/[^\w\s-]/g, '').trim().replace(/\s+/g, '-').toLowerCase()
  return `falha-${slug}${suffix}.png`
}
