import { BOARD_AXES } from '@/data/board'
import { getYear } from '@/lib/format'
import { formatGrade, positionToGrade } from '@/lib/grade'
import { resizeImage } from '@/lib/image'
import type { Game } from '@/types'

/** Instagram portrait (4:5). */
export const SHARE_SIZE = { width: 1080, height: 1350 } as const

const SERIF = '"Bodoni Moda Variable", "Didot", Georgia, serif'
const SANS = '"Inter Variable", system-ui, sans-serif'
const C = {
  forest: '#0F3227',
  deep: '#06130d',
  paper: '#F3F1EC',
  ink100: '#ECEDEA',
  ink300: '#AEB3AF',
  ink400: '#838985',
  ink500: '#565C58',
  line: 'rgba(255,255,255,0.08)',
}
const M = 80 // outer margin
const LOGO_CUT_ABOVE_BASELINE = 0.01

type Ctx = CanvasRenderingContext2D

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => resolve(img)
    img.onerror = reject
    img.src = src
  })
}

function setSpacing(ctx: Ctx, px: number) {
  // Supported in all evergreen browsers; ignored elsewhere.
  ;(ctx as Ctx & { letterSpacing?: string }).letterSpacing = `${px}px`
}

function roundedRect(ctx: Ctx, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath()
  ctx.roundRect(x, y, w, h, r)
}

function wrapLines(ctx: Ctx, text: string, maxWidth: number, maxLines: number): string[] {
  const words = text.split(/\s+/)
  const lines: string[] = []
  let line = ''
  for (const word of words) {
    const test = line ? `${line} ${word}` : word
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line)
      line = word
      if (lines.length === maxLines) break
    } else {
      line = test
    }
  }
  if (lines.length < maxLines && line) lines.push(line)
  if (lines.length === maxLines && words.join(' ') !== lines.join(' ')) {
    let last = lines[maxLines - 1]
    while (ctx.measureText(`${last}…`).width > maxWidth && last.length) last = last.slice(0, -1)
    lines[maxLines - 1] = `${last.trimEnd()}…`
  }
  return lines
}

function drawBackground(ctx: Ctx) {
  const { width, height } = SHARE_SIZE
  const gradient = ctx.createLinearGradient(0, 0, width, height)
  gradient.addColorStop(0, C.forest)
  gradient.addColorStop(1, C.deep)
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, width, height)

  // Brand watermark
  ctx.save()
  ctx.globalAlpha = 0.045
  ctx.fillStyle = '#fff'
  ctx.font = `400 170px ${SERIF}`
  ctx.rotate(-0.14)
  for (let y = -100; y < height + 300; y += 190) {
    for (let x = -300 + ((y / 190) % 2) * 160; x < width + 300; x += 640) ctx.fillText('FALHA', x, y)
  }
  ctx.restore()

  // Grain
  const tile = document.createElement('canvas')
  tile.width = tile.height = 128
  const tctx = tile.getContext('2d')!
  const data = tctx.createImageData(128, 128)
  for (let i = 0; i < data.data.length; i += 4) {
    const v = Math.random() * 255
    data.data[i] = data.data[i + 1] = data.data[i + 2] = v
    data.data[i + 3] = 14
  }
  tctx.putImageData(data, 0, 0)
  ctx.fillStyle = ctx.createPattern(tile, 'repeat')!
  ctx.fillRect(0, 0, width, height)
}

function drawLogo(ctx: Ctx, x: number, baseline: number, size: number) {
  // Same construction as <Logo>: the letters are cut just above the baseline
  // and the upper part is reflected below the cut.
  const cut = baseline - size * LOGO_CUT_ABOVE_BASELINE
  ctx.save()
  ctx.fillStyle = C.ink100
  ctx.font = `500 ${size}px ${SERIF}`
  setSpacing(ctx, -size * 0.01)
  const w = ctx.measureText('FALHA').width

  ctx.save()
  ctx.beginPath()
  ctx.rect(x - 4, cut - size, w + 8, size)
  ctx.clip()
  ctx.fillText('FALHA', x, baseline)
  ctx.restore()

  ctx.beginPath()
  ctx.rect(x - 4, cut, w + 8, size)
  ctx.clip()
  ctx.translate(0, 2 * cut)
  ctx.scale(1, -1)
  ctx.globalAlpha = 0.8
  ctx.fillText('FALHA', x, baseline)
  ctx.restore()
  return w
}

async function drawCover(ctx: Ctx, game: Game, x: number, y: number, w: number, h: number) {
  ctx.save()
  roundedRect(ctx, x, y, w, h, 26)
  ctx.clip()
  ctx.fillStyle = '#131614'
  ctx.fillRect(x, y, w, h)
  const src = resizeImage(game.bannerUrl ?? game.coverUrl, 1280)
  let drawn = false
  if (src) {
    try {
      const img = await loadImage(src)
      const scale = Math.max(w / img.width, h / img.height)
      const iw = img.width * scale
      const ih = img.height * scale
      ctx.drawImage(img, x + (w - iw) / 2, y + (h - ih) / 2, iw, ih)
      drawn = true
    } catch {
      // CORS or network failure: fall through to the typographic cover.
    }
  }
  if (!drawn) {
    ctx.fillStyle = C.forest
    ctx.fillRect(x, y, w, h)
    ctx.fillStyle = C.ink300
    ctx.font = `400 64px ${SERIF}`
    ctx.textAlign = 'center'
    ctx.fillText(game.title, x + w / 2, y + h / 2 + 20, w - 80)
    ctx.textAlign = 'left'
  }
  ctx.restore()
  ctx.strokeStyle = 'rgba(255,255,255,0.14)'
  ctx.lineWidth = 2
  roundedRect(ctx, x + 1, y + 1, w - 2, h - 2, 25)
  ctx.stroke()
}

function drawMiniBoard(ctx: Ctx, game: Game, x: number, y: number, size: number) {
  ctx.save()
  ctx.fillStyle = 'rgba(9,10,9,0.55)'
  roundedRect(ctx, x, y, size, size, 10)
  ctx.fill()
  ctx.strokeStyle = C.line
  ctx.lineWidth = 1.5
  for (let i = 1; i < 10; i++) {
    const p = (size / 10) * i
    ctx.beginPath()
    ctx.moveTo(x + p, y)
    ctx.lineTo(x + p, y + size)
    ctx.moveTo(x, y + p)
    ctx.lineTo(x + size, y + p)
    ctx.stroke()
  }
  ctx.strokeStyle = 'rgba(236,237,234,0.55)'
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.moveTo(x + size / 2, y)
  ctx.lineTo(x + size / 2, y + size)
  ctx.moveTo(x, y + size / 2)
  ctx.lineTo(x + size, y + size / 2)
  ctx.stroke()

  ctx.fillStyle = C.ink400
  ctx.font = `600 15px ${SANS}`
  setSpacing(ctx, 3)
  ctx.textAlign = 'center'
  ctx.fillText(BOARD_AXES.top.toUpperCase(), x + size / 2, y - 14)
  ctx.fillText(BOARD_AXES.bottom.toUpperCase(), x + size / 2, y + size + 30)
  ctx.textAlign = 'left'

  if (game.position) {
    const px = x + game.position.x * size
    const py = y + game.position.y * size
    ctx.fillStyle = 'rgba(146,194,170,0.22)'
    ctx.beginPath()
    ctx.arc(px, py, 24, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = C.paper
    ctx.beginPath()
    ctx.arc(px, py, 10, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.restore()
}

/** Draws the shareable card for a game and returns it as a PNG blob. */
export async function renderShareImage(game: Game): Promise<Blob> {
  await Promise.all([
    document.fonts.load(`500 64px ${SERIF}`),
    document.fonts.load(`italic 400 36px ${SERIF}`),
    document.fonts.load(`600 20px ${SANS}`),
  ]).catch(() => undefined)

  const canvas = document.createElement('canvas')
  canvas.width = SHARE_SIZE.width
  canvas.height = SHARE_SIZE.height
  const ctx = canvas.getContext('2d')!
  const contentWidth = SHARE_SIZE.width - M * 2

  drawBackground(ctx)

  // Header
  drawLogo(ctx, M, 132, 72)
  ctx.fillStyle = C.ink100
  ctx.font = `600 22px ${SANS}`
  setSpacing(ctx, 6)
  ctx.textAlign = 'right'
  ctx.fillText('NOTA NAVALHA', SHARE_SIZE.width - M, 112)
  ctx.fillStyle = C.ink400
  ctx.font = `400 18px ${SANS}`
  ctx.fillText(String(new Date().getFullYear()), SHARE_SIZE.width - M, 142)
  ctx.textAlign = 'left'

  // Cover
  const coverY = 200
  const coverH = Math.round((contentWidth * 9) / 16)
  await drawCover(ctx, game, M, coverY, contentWidth, coverH)

  // Title + meta
  let cursor = coverY + coverH + 96
  ctx.fillStyle = C.ink100
  ctx.font = `500 68px ${SERIF}`
  setSpacing(ctx, -1)
  for (const line of wrapLines(ctx, game.title, contentWidth, 2)) {
    ctx.fillText(line, M, cursor)
    cursor += 74
  }
  ctx.fillStyle = C.ink400
  ctx.font = `400 22px ${SANS}`
  setSpacing(ctx, 1)
  const meta = [getYear(game.releaseDate), game.developers[0], game.platforms.slice(0, 2).join(', ')]
    .filter(Boolean)
    .join('  ·  ')
  if (meta) ctx.fillText(meta, M, cursor - 22)

  // Mini board (right) and comment (left)
  const boardSize = 250
  const boardX = SHARE_SIZE.width - M - boardSize
  const boardY = SHARE_SIZE.height - M - boardSize - 20
  drawMiniBoard(ctx, game, boardX, boardY, boardSize)

  const leftWidth = boardX - M - 60
  if (game.comment) {
    ctx.fillStyle = C.ink300
    ctx.font = `italic 400 32px ${SERIF}`
    setSpacing(ctx, 0)
    let y = cursor + 34
    for (const line of wrapLines(ctx, `“${game.comment}”`, leftWidth, 3)) {
      ctx.fillText(line, M, y)
      y += 42
    }
  }

  // Grade
  const grade = game.position ? positionToGrade(game.position) : null
  const gradeBaseline = SHARE_SIZE.height - M - 50
  ctx.font = `500 168px ${SERIF}`
  setSpacing(ctx, -4)
  if (grade) {
    ctx.fillStyle = C.paper
    ctx.fillText(grade.quality, M - 6, gradeBaseline)
    const qw = ctx.measureText(grade.quality).width
    ctx.fillStyle = C.ink400
    ctx.fillText(String(grade.interest), M - 6 + qw + 6, gradeBaseline)
  } else {
    ctx.fillStyle = C.ink500
    ctx.fillText('—', M, gradeBaseline)
  }
  ctx.fillStyle = C.ink400
  ctx.font = `600 16px ${SANS}`
  setSpacing(ctx, 4)
  ctx.fillText(
    grade ? `QUALIDADE ${grade.quality}  ·  INTERESSE ${grade.interest}` : 'SEM NOTA',
    M,
    gradeBaseline + 40,
  )

  return new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('Falha ao gerar a imagem.'))), 'image/png'),
  )
}

export function shareFileName(game: Game): string {
  const grade = game.position ? `-${formatGrade(positionToGrade(game.position))}` : ''
  const slug = game.title.normalize('NFD').replace(/[^\w\s-]/g, '').trim().replace(/\s+/g, '-').toLowerCase()
  return `falha-${slug}${grade}.png`
}
