// =====================================================================
// Edge Function: telegram-notify
//
// O site manda a imagem de compartilhar (gerada no navegador) e esta
// função posta no grupo do Telegram com uma legenda.
//
// Quem pode: só quem está no modo edição (os apresentadores). O token da
// sessão de edição e a repetição são conferidos no banco por
// claim_telegram: uma review por jogo e uma Nota Navalha por
// apresentador por jogo. O token do bot fica só aqui.
//
// Segredos (supabase secrets set ...):
//   TELEGRAM_BOT_TOKEN   token do @BotFather
//   TELEGRAM_CHAT_ID     id do grupo (começa com -100...)
//   SITE_URL             opcional, endereço do site (ex.: https://user.github.io/repo)
//
// Pedido (multipart/form-data):
//   token      token da sessão de edição (o site recebe no login)
//   kind       "review" | "nota"
//   gameId     id do jogo
//   member     apresentador (só para "nota")
//   caption    legenda pronta, texto simples (o site monta)
//   path       caminho no site (ex.: "/jogo/abc")
//   photo      a imagem (PNG/JPEG)
// =====================================================================

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

const KINDS = ['review', 'nota'] as const
const MAX_PHOTO_BYTES = 10 * 1024 * 1024 // limite do sendPhoto do Telegram
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS, 'Content-Type': 'application/json' },
  })
}

function escapeHtml(s: string) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

/** Chama uma função SQL pública com a chave anônima (a mesma do site). */
async function rpc(name: string, args: Record<string, unknown>) {
  const url = Deno.env.get('SUPABASE_URL')!
  const anon = Deno.env.get('SUPABASE_ANON_KEY')!
  const res = await fetch(`${url}/rest/v1/rpc/${name}`, {
    method: 'POST',
    headers: { apikey: anon, Authorization: `Bearer ${anon}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(args),
  })
  const body = await res.json().catch(() => null)
  return { ok: res.ok, body }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS })
  if (req.method !== 'POST') return json({ error: 'method_not_allowed' }, 405)

  const token = Deno.env.get('TELEGRAM_BOT_TOKEN')
  const chatId = Deno.env.get('TELEGRAM_CHAT_ID')
  if (!token || !chatId) return json({ error: 'telegram_not_configured' }, 500)

  let form: FormData
  try {
    form = await req.formData()
  } catch {
    return json({ error: 'invalid_form' }, 400)
  }

  const editToken = String(form.get('token') ?? '')
  const kind = String(form.get('kind') ?? '')
  const gameId = String(form.get('gameId') ?? '')
  const member = kind === 'nota' ? String(form.get('member') ?? '') : ''
  const caption = String(form.get('caption') ?? '').trim()
  const path = String(form.get('path') ?? '').trim()
  const photo = form.get('photo')

  if (!(KINDS as readonly string[]).includes(kind)) return json({ error: 'invalid_kind' }, 400)
  if (!UUID.test(gameId)) return json({ error: 'invalid_game' }, 400)
  if (kind === 'nota' && !member) return json({ error: 'missing_member' }, 400)
  if (!caption) return json({ error: 'missing_caption' }, 400)
  if (!(photo instanceof File) || photo.size === 0) return json({ error: 'missing_photo' }, 400)
  if (photo.size > MAX_PHOTO_BYTES) return json({ error: 'photo_too_large' }, 413)

  // Sessão + "já mandei este?" numa ida só ao banco.
  const args = { p_token: editToken, p_game: gameId, p_kind: kind, p_member: member }
  const claim = await rpc('claim_telegram', args)
  if (!claim.ok) {
    const invalid = claim.body?.code === '28P01'
    return json({ error: invalid ? 'invalid_session' : 'claim_failed' }, invalid ? 401 : 500)
  }
  if (claim.body !== true) return json({ ok: true, skipped: 'already_sent' })

  let text = escapeHtml(caption.slice(0, 850))
  const site = Deno.env.get('SITE_URL')
  if (site && path.startsWith('/')) {
    // O site usa HashRouter e pode morar num subcaminho (GitHub Pages): base + "/#" + rota.
    const link = `${site.replace(/\/+$/, '')}/#${path}`
    text += `\n\n<a href="${escapeHtml(link)}">Ver no site</a>`
  }

  const tg = new FormData()
  tg.append('chat_id', chatId)
  tg.append('caption', text.slice(0, 1024))
  tg.append('parse_mode', 'HTML')
  tg.append('photo', photo, photo.name || 'nota-navalha.png')

  const res = await fetch(`https://api.telegram.org/bot${token}/sendPhoto`, { method: 'POST', body: tg })
  const out = await res.json().catch(() => ({}))
  if (!res.ok || !out.ok) {
    console.error('telegram error', res.status, out)
    await rpc('release_telegram', args) // deixa tentar de novo depois
    return json({ error: 'telegram_failed', description: out.description ?? null }, 502)
  }

  // Guarda a imagem enviada (maior tamanho) para o bot reaproveitar nos comandos.
  const sizes = out.result?.photo as { file_id: string }[] | undefined
  const fileId = sizes?.[sizes.length - 1]?.file_id
  if (fileId) await rpc('save_telegram_photo', { ...args, p_file_id: fileId })

  return json({ ok: true, message_id: out.result?.message_id })
})
