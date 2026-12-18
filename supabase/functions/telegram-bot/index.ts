// =====================================================================
// Edge Function: telegram-bot
//
// Responde aos comandos do bot no Telegram (webhook):
//   /nota <jogo>     notas dos apresentadores e a média
//   /review <jogo>   quem escreveu, um trecho e o link
//   /top             os mais bem avaliados
//   /jogando         o que está em andamento
//   /ajuda           a lista de comandos
// Só lê dados que já são públicos no site.
//
// Segurança: o Telegram manda em cada chamada o cabeçalho
// X-Telegram-Bot-Api-Secret-Token, que tem de bater com um segredo
// derivado do token do bot (ninguém mais o conhece).
//
// Configuração (uma vez, depois de publicar): POST ?setup com a senha de
// edição registra o webhook e o menu de comandos:
//   curl -X POST "<SUPABASE_URL>/functions/v1/telegram-bot?setup" \
//        -H "Content-Type: application/json" -d '{"password":"<senha>"}'
//
// Segredos já usados pela telegram-notify: TELEGRAM_BOT_TOKEN, SITE_URL.
// =====================================================================

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!
const ANON = Deno.env.get('SUPABASE_ANON_KEY')!
const SERVICE = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
const TOKEN = Deno.env.get('TELEGRAM_BOT_TOKEN') ?? ''
const SITE = (Deno.env.get('SITE_URL') ?? '').replace(/\/+$/, '')

/** Mesma ordem e nomes de src/data/members.ts. */
const MEMBERS = [
  { id: 'andre', name: 'André' },
  { id: 'jota', name: 'Jota' },
  { id: 'falha', name: 'Back' },
] as const

const QUALITY = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J'] as const
const BOARD_SIZE = 10

const COMMANDS = [
  { command: 'nota', description: 'Notas de um jogo — /nota nome do jogo' },
  { command: 'review', description: 'Review de um jogo — /review nome do jogo' },
  { command: 'top', description: 'Os jogos mais bem avaliados' },
  { command: 'jogando', description: 'O que está em andamento' },
  { command: 'ajuda', description: 'Lista de comandos' },
]

type Position = { x: number; y: number }
interface Game {
  id: string
  title: string
  status?: string
  ratings?: Record<string, Position>
  review?: string
  reviewBy?: string
  coverUrl?: string
  bannerUrl?: string
  promise?: { year?: number; member?: string } | null
}

// ---------------------------------------------------------------------
// Notas (iguais a src/lib/grade.ts e src/lib/ratings.ts)
// ---------------------------------------------------------------------

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v))

function grade(p: Position) {
  const column = clamp(Math.floor(clamp(p.x, 0, 1) * BOARD_SIZE), 0, BOARD_SIZE - 1)
  const row = clamp(Math.floor(clamp(p.y, 0, 1) * BOARD_SIZE), 0, BOARD_SIZE - 1)
  return { quality: QUALITY[row], interest: column + 1 }
}
const formatGrade = (p: Position) => {
  const g = grade(p)
  return `${g.quality}${g.interest}`
}
const sortValue = (p: Position) => {
  const g = grade(p)
  return (BOARD_SIZE - QUALITY.indexOf(g.quality)) * 100 + g.interest
}

function ratingsOf(game: Game): [string, Position][] {
  return MEMBERS.flatMap((m) => {
    const p = game.ratings?.[m.id]
    return p && Number.isFinite(p.x) && Number.isFinite(p.y) ? [[m.id, p] as [string, Position]] : []
  })
}

function average(game: Game): Position | null {
  const list = ratingsOf(game)
  if (!list.length) return null
  const sum = list.reduce((a, [, p]) => ({ x: a.x + p.x, y: a.y + p.y }), { x: 0, y: 0 })
  return { x: sum.x / list.length, y: sum.y / list.length }
}

const memberName = (id?: string) => MEMBERS.find((m) => m.id === id)?.name ?? 'Alguém'

// ---------------------------------------------------------------------
// Dados
// ---------------------------------------------------------------------

async function loadGames(): Promise<Game[]> {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/games?select=data`, {
    headers: { apikey: ANON, Authorization: `Bearer ${ANON}` },
  })
  if (!res.ok) throw new Error(`games ${res.status}`)
  const rows = (await res.json()) as { data: Game }[]
  return rows.map((r) => r.data).filter((g) => g?.id && g?.title)
}

/** Imagem que o aviso já mandou para este jogo, se houver. */
async function savedPhoto(gameId: string, kind: 'nota' | 'review'): Promise<string | null> {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/telegram_photo`, {
    method: 'POST',
    headers: { apikey: SERVICE, Authorization: `Bearer ${SERVICE}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ p_game: gameId, p_kind: kind }),
  })
  if (!res.ok) return null
  return ((await res.json()) as string | null) || null
}

const normalize = (s: string) =>
  s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()

type Found = { game: Game } | { options: Game[] } | { none: true }

/** Acha um jogo pelo nome: exato, depois começo, depois todas as palavras. */
function findGame(games: Game[], query: string): Found {
  const q = normalize(query)
  if (!q) return { none: true }
  const words = q.split(' ')
  const named = games.map((game) => ({ game, n: normalize(game.title) }))
  const exact = named.find((g) => g.n === q)
  if (exact) return { game: exact.game }
  const starts = named.filter((g) => g.n.startsWith(q))
  if (starts.length === 1) return { game: starts[0].game }
  const all = named.filter((g) => words.every((w) => g.n.split(' ').some((t) => t.startsWith(w)) || g.n.includes(w)))
  const pool = starts.length ? starts : all
  if (pool.length === 1) return { game: pool[0].game }
  if (pool.length > 1) return { options: pool.slice(0, 6).map((g) => g.game) }
  return { none: true }
}

// ---------------------------------------------------------------------
// Telegram
// ---------------------------------------------------------------------

function esc(s: string) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

const link = (path: string, label: string) => (SITE ? `\n\n<a href="${esc(`${SITE}/#${path}`)}">${label}</a>` : '')

async function tg(method: string, body: Record<string, unknown>) {
  const res = await fetch(`https://api.telegram.org/bot${TOKEN}/${method}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  const out = await res.json().catch(() => ({}))
  if (!out.ok) console.error(method, res.status, out)
  return out
}

interface Reply {
  text: string
  photo?: string | null
}

async function reply(chatId: number, replyTo: number, r: Reply) {
  const base = { chat_id: chatId, parse_mode: 'HTML', reply_parameters: { message_id: replyTo, allow_sending_without_reply: true } }
  if (r.photo && r.text.length <= 1024) {
    const out = await tg('sendPhoto', { ...base, photo: r.photo, caption: r.text })
    if (out.ok) return
    // Capa fora do ar ou file_id inválido: manda só o texto.
  }
  await tg('sendMessage', { ...base, text: r.text, link_preview_options: { is_disabled: true } })
}

/** Segredo do webhook, derivado do token: só o Telegram (que recebeu no setWebhook) o envia. */
async function webhookSecret() {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`falha-webhook:${TOKEN}`))
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('')
}

// ---------------------------------------------------------------------
// Comandos
// ---------------------------------------------------------------------

const HELP = [
  '<b>Comandos do Falha</b>',
  '',
  '/nota <i>jogo</i> — notas dos três e a média',
  '/review <i>jogo</i> — a review de um jogo',
  '/top — os mais bem avaliados',
  '/jogando — o que está em andamento',
  '',
  'O nome pode ser só um pedaço: <code>/nota hollow</code>',
].join('\n')

function notFound(query: string, found: Found, command: string): Reply | null {
  if ('game' in found) return null
  if ('options' in found) {
    const list = found.options.map((g) => `• ${esc(g.title)}`).join('\n')
    return { text: `Achei mais de um jogo para “${esc(query)}”:\n\n${list}\n\nTente o nome mais completo, por exemplo:\n<code>/${command} ${esc(found.options[0].title)}</code>` }
  }
  return { text: `Não achei nenhum jogo com “${esc(query)}” na biblioteca.` }
}

async function cmdNota(query: string): Promise<Reply> {
  if (!query) return { text: 'Use assim: <code>/nota nome do jogo</code>' }
  const found = findGame(await loadGames(), query)
  const miss = notFound(query, found, 'nota')
  if (miss || !('game' in found)) return miss!
  const game = found.game
  const list = ratingsOf(game)
  const path = `/nota-navalha/${game.id}`
  if (!list.length) {
    return { text: `🪒 <b>${esc(game.title)}</b>\n\nNinguém deu nota ainda.${link(path, 'Ver no site')}`, photo: game.bannerUrl ?? game.coverUrl }
  }
  const lines = list.map(([id, p]) => `${memberName(id)}: <b>${formatGrade(p)}</b>`)
  const avg = average(game)!
  if (list.length > 1) lines.push('', `Média: <b>${formatGrade(avg)}</b>`)
  const photo = (await savedPhoto(game.id, 'nota')) ?? game.bannerUrl ?? game.coverUrl
  return { text: `🪒 <b>${esc(game.title)}</b>\n\n${lines.join('\n')}${link(path, 'Ver no tabuleiro')}`, photo }
}

/** Markdown em texto corrido (igual a plainParagraphs do site). */
function plain(markdown: string) {
  return markdown
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .split(/\n\s*\n/)
    .map((b) =>
      b
        .replace(/^\s*(?:#{1,6}|>+|[-*+]|\d+\.)\s+/gm, '')
        .replace(/(\*\*|__|\*|_|~~|`)(.+?)\1/g, '$2')
        .replace(/\s+/g, ' ')
        .trim(),
    )
    .filter(Boolean)
    .join('\n\n')
}

async function cmdReview(query: string): Promise<Reply> {
  if (!query) return { text: 'Use assim: <code>/review nome do jogo</code>' }
  const found = findGame(await loadGames(), query)
  const miss = notFound(query, found, 'review')
  if (miss || !('game' in found)) return miss!
  const game = found.game
  const path = `/jogo/${game.id}`
  if (!game.review?.trim()) return { text: `📝 <b>${esc(game.title)}</b> ainda não tem review.${link(path, 'Ver no site')}` }

  const head = `📝 <b>${esc(game.title)}</b>\npor ${esc(memberName(game.reviewBy))}\n\n`
  const tail = link(path, 'Ler a review inteira')
  const room = 1024 - head.length - tail.length - 10
  let body = plain(game.review)
  if (esc(body).length > room) {
    body = body.slice(0, room)
    while (esc(body).length > room - 1) body = body.slice(0, -10)
    body = `${body.replace(/\s+\S*$/, '')}…`
  }
  const photo = (await savedPhoto(game.id, 'review')) ?? game.bannerUrl ?? game.coverUrl
  return { text: `${head}${esc(body)}${tail}`, photo }
}

async function cmdTop(): Promise<Reply> {
  const ranked = (await loadGames())
    .map((game) => ({ game, avg: average(game), count: ratingsOf(game).length }))
    .filter((r): r is { game: Game; avg: Position; count: number } => r.avg !== null)
    .sort((a, b) => sortValue(b.avg) - sortValue(a.avg) || b.count - a.count || a.game.title.localeCompare(b.game.title))
    .slice(0, 10)
  if (!ranked.length) return { text: 'Nenhum jogo tem nota ainda.' }
  const medals = ['🥇', '🥈', '🥉']
  const lines = ranked.map(
    (r, i) => `${medals[i] ?? `${i + 1}.`} ${esc(r.game.title)} — <b>${formatGrade(r.avg)}</b>${r.count > 1 ? ` <i>(${r.count} notas)</i>` : ''}`,
  )
  return { text: `🏆 <b>Top Nota Navalha</b>\n\n${lines.join('\n')}${link('/nota-navalha/geral', 'Ver o tabuleiro geral')}` }
}

async function cmdJogando(): Promise<Reply> {
  const playing = (await loadGames())
    .filter((g) => g.status === 'playing')
    .sort((a, b) => a.title.localeCompare(b.title))
  if (!playing.length) return { text: '🎮 Nada em andamento agora.' }
  const lines = playing.map((g) => {
    const promise = g.promise?.member ? ` <i>(promessa de ${esc(memberName(g.promise.member))})</i>` : ''
    return `• ${esc(g.title)}${promise}`
  })
  return { text: `🎮 <b>Jogando agora</b>\n\n${lines.join('\n')}${link('/biblioteca', 'Ver a biblioteca')}` }
}

// ---------------------------------------------------------------------
// Servidor
// ---------------------------------------------------------------------

let botUsername: string | null = null
async function username() {
  if (!botUsername) botUsername = ((await tg('getMe', {})).result?.username as string | undefined)?.toLowerCase() ?? ''
  return botUsername
}

async function setup(req: Request) {
  const { password } = (await req.json().catch(() => ({}))) as { password?: string }
  // A senha passa pelo mesmo login do site (com limite de tentativas); a sessão é fechada em seguida.
  const call = (name: string, args: Record<string, unknown>) =>
    fetch(`${SUPABASE_URL}/rest/v1/rpc/${name}`, {
      method: 'POST',
      headers: { apikey: ANON, Authorization: `Bearer ${ANON}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(args),
    })
  const login = await call('editor_login', { p_password: password ?? '' })
  if (login.status === 429) return Response.json({ error: 'too_many_attempts' }, { status: 429 })
  const token = login.ok ? ((await login.json()) as string | null) : null
  if (!token) return Response.json({ error: 'invalid_password' }, { status: 401 })
  await call('editor_logout', { p_token: token })

  const webhook = await tg('setWebhook', {
    url: `${SUPABASE_URL}/functions/v1/telegram-bot`,
    secret_token: await webhookSecret(),
    allowed_updates: ['message'],
    drop_pending_updates: true,
  })
  const commands = await tg('setMyCommands', { commands: COMMANDS })
  return Response.json({ webhook: webhook.ok, commands: commands.ok, description: webhook.description ?? null })
}

Deno.serve(async (req) => {
  if (!TOKEN) return Response.json({ error: 'telegram_not_configured' }, { status: 500 })
  if (req.method !== 'POST') return new Response('ok')
  if (new URL(req.url).searchParams.has('setup')) return setup(req)

  if (req.headers.get('x-telegram-bot-api-secret-token') !== (await webhookSecret())) {
    return new Response('forbidden', { status: 403 })
  }

  const update = await req.json().catch(() => null)
  const message = update?.message
  const text: string | undefined = message?.text
  if (!message || !text?.startsWith('/')) return new Response('ok')

  // "/nota@falha_game_bot hollow" → comando "nota", argumento "hollow".
  const [head, ...rest] = text.trim().split(/\s+/)
  const [command, target] = head.slice(1).toLowerCase().split('@')
  if (target && target !== (await username())) return new Response('ok') // comando de outro bot
  const query = rest.join(' ').slice(0, 100)

  try {
    let r: Reply | null = null
    if (command === 'nota' || command === 'notas') r = await cmdNota(query)
    else if (command === 'review') r = await cmdReview(query)
    else if (command === 'top') r = await cmdTop()
    else if (command === 'jogando') r = await cmdJogando()
    else if (command === 'ajuda' || command === 'start' || command === 'help') r = { text: HELP }
    if (r) await reply(message.chat.id, message.message_id, r)
  } catch (error) {
    console.error('command failed', command, error)
    await reply(message.chat.id, message.message_id, { text: 'Deu algum erro aqui. Tenta de novo daqui a pouco.' })
  }
  // Sempre 200: senão o Telegram repete a mesma mensagem.
  return new Response('ok')
})
