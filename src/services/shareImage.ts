import { BOARD_AXES, BOARD_SIZE } from '@/data/board'
import { getMember } from '@/data/members'
import { toRoman } from '@/lib/format'
import { formatGrade } from '@/lib/grade'
import { resizeImage } from '@/lib/image'
import { ratingEntries } from '@/lib/ratings'
import { getGrade } from '@/lib/stats'
import { QUALITY_LETTERS, type Game, type Grade } from '@/types'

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

function drawBoard(ctx: Ctx, x: number, y: number, size: number) {
  const cell = size / BOARD_SIZE
  ctx.save()
  ctx.fillStyle = 'rgba(9,10,9,0.62)'
  roundedRect(ctx, x, y, size, size, 8)
  ctx.fill()
  ctx.strokeStyle = 'rgba(255,255,255,0.18)'
  ctx.lineWidth = 2
  ctx.stroke()

  ctx.strokeStyle = C.line
  ctx.lineWidth = 1.2
  for (let i = 1; i < BOARD_SIZE; i++) {
    ctx.beginPath()
    ctx.moveTo(x + cell * i, y)
    ctx.lineTo(x + cell * i, y + size)
    ctx.moveTo(x, y + cell * i)
    ctx.lineTo(x + size, y + cell * i)
    ctx.stroke()
  }
  ctx.strokeStyle = 'rgba(236,237,234,0.7)'
  ctx.lineWidth = 2.5
  ctx.beginPath()
  ctx.moveTo(x + size / 2, y)
  ctx.lineTo(x + size / 2, y + size)
  ctx.moveTo(x, y + size / 2)
  ctx.lineTo(x + size, y + size / 2)
  ctx.stroke()

  // Scale markers: letters on the vertical axis, numbers on the horizontal one.
  ctx.fillStyle = C.ink300
  ctx.font = `600 15px ${SANS}`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  setSpacing(ctx, 0)
  for (let i = 0; i < BOARD_SIZE; i++) {
    const centre = cell * (i + 0.5)
    const letterX = i < BOARD_SIZE / 2 ? x + size / 2 + 18 : x + size / 2 - 18
    ctx.fillText(QUALITY_LETTERS[i], letterX, y + centre)
    const numberY = i < BOARD_SIZE / 2 ? y + size / 2 - 18 : y + size / 2 + 18
    ctx.fillText(String(i + 1), x + centre, numberY)
  }

  // Edge labels
  ctx.fillStyle = C.ink100
  ctx.font = `700 14px ${SANS}`
  setSpacing(ctx, 4)
  const label = (text: string, lx: number, ly: number, angle = 0) => {
    ctx.save()
    ctx.translate(lx, ly)
    ctx.rotate(angle)
    const w = ctx.measureText(text).width + 24
    ctx.fillStyle = '#131614'
    roundedRect(ctx, -w / 2, -14, w, 28, 6)
    ctx.fill()
    ctx.strokeStyle = 'rgba(255,255,255,0.15)'
    ctx.lineWidth = 1.5
    ctx.stroke()
    ctx.fillStyle = C.ink100
    ctx.fillText(text, 0, 1)
    ctx.restore()
  }
  label(BOARD_AXES.top.toUpperCase(), x + size / 2, y)
  label(BOARD_AXES.bottom.toUpperCase(), x + size / 2, y + size)
  label(BOARD_AXES.left.toUpperCase(), x, y + size / 2, -Math.PI / 2)
  label(BOARD_AXES.right.toUpperCase(), x + size, y + size / 2, Math.PI / 2)
  ctx.restore()
}

/** Each host's face as a sticker at their grade, like the Falha posts. */
async function drawAvatars(ctx: Ctx, game: Game, x: number, y: number, size: number) {
  const radius = 40
  for (const [memberId, position] of ratingEntries(game.ratings)) {
    const member = getMember(memberId)
    if (!member) continue
    const cx = x + position.x * size
    const cy = y + position.y * size
    ctx.save()
    ctx.shadowColor = 'rgba(0,0,0,0.6)'
    ctx.shadowBlur = 18
    ctx.shadowOffsetY = 6
    ctx.fillStyle = C.paper
    ctx.beginPath()
    ctx.arc(cx, cy, radius + 5, 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()
    try {
      const img = await loadImage(member.avatar)
      ctx.save()
      ctx.beginPath()
      ctx.arc(cx, cy, radius, 0, Math.PI * 2)
      ctx.clip()
      // Same crop as the UI sticker: zoom in on the face.
      const zoom = 1.35
      const d = radius * 2 * zoom
      ctx.drawImage(img, cx - d / 2, cy - d / 2, d, d)
      ctx.restore()
    } catch {
      // Missing avatar: the white disc alone still marks the spot.
    }
  }
}

function drawGrade(ctx: Ctx, grade: Grade | null, x: number, baseline: number) {
  ctx.save()
  ctx.font = `500 120px ${SERIF}`
  setSpacing(ctx, -3)
  if (grade) {
    ctx.fillStyle = C.paper
    ctx.fillText(grade.quality, x, baseline)
    const qw = ctx.measureText(grade.quality).width
    ctx.fillStyle = C.ink400
    ctx.fillText(String(grade.interest), x + qw + 4, baseline)
  } else {
    ctx.fillStyle = C.ink500
    ctx.fillText('—', x, baseline)
  }
  ctx.restore()
}

/** Draws the shareable post for a game and returns it as a PNG blob. */
export async function renderShareImage(game: Game): Promise<Blob> {
  await Promise.all([
    document.fonts.load(`500 64px ${SERIF}`),
    document.fonts.load(`italic 400 36px ${SERIF}`),
    document.fonts.load(`600 20px ${SANS}`),
  ]).catch(() => undefined)

  const { width, height } = SHARE_SIZE
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')!

  drawBackground(ctx)

  // Header
  drawLogo(ctx, M, 112, 60)
  ctx.fillStyle = C.ink100
  ctx.font = `600 22px ${SANS}`
  setSpacing(ctx, 6)
  ctx.textAlign = 'right'
  ctx.fillText('NOTA NAVALHA', width - M, 96)
  ctx.fillStyle = C.ink400
  ctx.font = `400 18px ${SANS}`
  ctx.fillText(toRoman(new Date().getFullYear()), width - M, 126)
  ctx.textAlign = 'left'

  // Board with the hosts' faces
  const boardSize = 720
  const boardX = (width - boardSize) / 2
  const boardY = 196
  drawBoard(ctx, boardX, boardY, boardSize)
  await drawAvatars(ctx, game, boardX, boardY, boardSize)

  // Bottom: banner on the left, title and average grade on the right
  const bottomY = boardY + boardSize + 54
  const coverW = 440
  const coverH = Math.round((coverW * 9) / 16)
  await drawCover(ctx, game, M, bottomY, coverW, coverH)

  const textX = M + coverW + 44
  const textW = width - M - textX
  let cursor = bottomY + 44
  ctx.fillStyle = C.ink100
  ctx.font = `500 44px ${SERIF}`
  setSpacing(ctx, -0.5)
  for (const line of wrapLines(ctx, game.title, textW, 2)) {
    ctx.fillText(line, textX, cursor)
    cursor += 48
  }
  if (game.comment) {
    ctx.fillStyle = C.ink300
    ctx.font = `italic 400 22px ${SERIF}`
    setSpacing(ctx, 0)
    for (const line of wrapLines(ctx, `“${game.comment}”`, textW, 2)) {
      ctx.fillText(line, textX, cursor)
      cursor += 28
    }
  }

  const gradeBaseline = bottomY + coverH + 6
  drawGrade(ctx, getGrade(game), textX - 4, gradeBaseline)
  ctx.fillStyle = C.ink400
  ctx.font = `600 14px ${SANS}`
  setSpacing(ctx, 4)
  ctx.textAlign = 'right'
  ctx.fillText('MÉDIA', width - M, gradeBaseline - 8)
  ctx.textAlign = 'left'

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
