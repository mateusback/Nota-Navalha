import { getMember, type MemberId } from '@/data/members'
import { formatGrade, positionToGrade } from '@/lib/grade'
import { repository } from '@/services/repository'
import { renderReviewImage, renderShareImage, shareFileName } from '@/services/shareImage'
import type { BoardPosition, Game } from '@/types'

/**
 * Avisos automáticos no grupo do Telegram (Edge Function telegram-notify).
 * Só saem do site público, com a senha de edição: visitantes nunca avisam.
 * O banco garante que cada aviso sai uma vez só (supabase/telegram.sql).
 */

const url = import.meta.env.VITE_SUPABASE_URL
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

/** Arrastar o avatar pelo tabuleiro gera várias notas: espera ele soltar de vez. */
const NOTA_SETTLE_MS = 15_000

const enabled = () => repository.kind === 'supabase' && !!url && !!anonKey

interface Notice {
  kind: 'review' | 'nota'
  game: Game
  member?: MemberId
  caption: string
  path: string
  render: () => Promise<Blob>
}

async function send(notice: Notice, password: string) {
  const photo = await notice.render()
  const form = new FormData()
  form.append('password', password)
  form.append('kind', notice.kind)
  form.append('gameId', notice.game.id)
  if (notice.member) form.append('member', notice.member)
  form.append('caption', notice.caption)
  form.append('path', notice.path)
  form.append('photo', photo, shareFileName(notice.game))

  const res = await fetch(`${url}/functions/v1/telegram-notify`, {
    method: 'POST',
    headers: { apikey: anonKey!, Authorization: `Bearer ${anonKey}` },
    body: form,
  })
  if (!res.ok) throw new Error(`telegram-notify ${res.status}: ${await res.text()}`)
}

function fire(notice: Notice, password: string) {
  // Aviso é extra: se falhar, o que foi salvo continua salvo.
  send(notice, password).catch((error) => console.warn('Aviso no Telegram falhou', error))
}

const memberName = (member: MemberId | undefined) => getMember(member)?.name ?? 'Alguém'

/** Legenda do aviso de Nota Navalha: "Back adicionou uma nova nota: Jogo - B9". */
export function notaCaption(game: Game, member: MemberId, position: BoardPosition) {
  return `${memberName(member)} adicionou uma nova nota: ${game.title} - ${formatGrade(positionToGrade(position))}`
}

/** Legenda do aviso de review: "Back adicionou uma review: Jogo." */
export function reviewCaption(game: Game) {
  return `${memberName(game.reviewBy)} adicionou uma review: ${game.title}.`
}

/** Primeira review de um jogo: imagem com o texto e a foto de quem escreveu. */
export function notifyReview(game: Game, password: string) {
  if (!enabled() || !password || !game.review?.trim()) return
  fire(
    {
      kind: 'review',
      game,
      caption: reviewCaption(game),
      path: `/jogo/${game.id}`,
      render: () => renderReviewImage(game, game.reviewBy),
    },
    password,
  )
}

const pending = new Map<string, ReturnType<typeof setTimeout>>()

/**
 * Primeira Nota Navalha de um apresentador num jogo. Espera a nota assentar
 * (cada ajuste reinicia a espera) e manda a imagem com o estado mais recente
 * do jogo; se a nota for tirada nesse meio-tempo, não manda.
 * `firstTime`: o apresentador não tinha nota neste jogo antes deste ajuste.
 */
export function scheduleNotaNotice(
  gameId: string,
  member: MemberId,
  firstTime: boolean,
  password: string,
  latest: () => Game | undefined,
) {
  if (!enabled() || !password) return
  const key = `${gameId}:${member}`
  if (!firstTime && !pending.has(key)) return
  clearTimeout(pending.get(key))
  pending.set(
    key,
    setTimeout(() => {
      pending.delete(key)
      const game = latest()
      const position = game?.ratings[member]
      if (!game || !position) return
      fire(
        {
          kind: 'nota',
          game,
          member,
          caption: notaCaption(game, member, position),
          path: `/nota-navalha/${game.id}`,
          render: () => renderShareImage(game),
        },
        password,
      )
    }, NOTA_SETTLE_MS),
  )
}

/** A nota foi tirada antes de assentar: cancela o aviso. */
export function cancelNotaNotice(gameId: string, member: MemberId) {
  const key = `${gameId}:${member}`
  clearTimeout(pending.get(key))
  pending.delete(key)
}
