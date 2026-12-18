import { createClient, type PostgrestError } from '@supabase/supabase-js'
import { normalizeAwards } from '@/lib/awards'
import { getCaptchaToken } from '@/services/captcha'
import { storage, STORAGE_KEYS } from '@/services/storage'
import type { AwardVotes } from '@/types'
import { normalizeGame } from '@/lib/game'
import type { Game, HistoryEntry, VoteSummary } from '@/types'
import { RepositoryError, type JournalData, type JournalRepository } from './types'

const HISTORY_PAGE = 200

function toError(error: PostgrestError | Error): RepositoryError {
  if ('code' in error && error.code === '28P01')
    return new RepositoryError('O modo edição expirou neste navegador. Entre de novo com a senha.', 'invalid-session')
  if ('code' in error && error.code === 'PT429')
    return new RepositoryError('Muitas tentativas de senha. Espere alguns minutos e tente de novo.', 'too-many-attempts')
  if (error.message?.toLowerCase().includes('fetch')) return new RepositoryError('Sem conexão com o servidor.', 'network')
  return new RepositoryError(error.message || 'Erro ao salvar.', 'unknown')
}

async function check<T>(request: PromiseLike<{ data: T; error: PostgrestError | null }>): Promise<T> {
  const { data, error } = await request
  if (error) throw toError(error)
  return data
}

const asGame = (data: unknown) => normalizeGame(data as Record<string, unknown>)

/**
 * Public, shared repository. The anon key is public by design: reads are open
 * through RLS and every write goes through SQL functions that check an edit
 * session (see supabase/migrations). Visitors vote through an anonymous
 * Supabase login, created on their first vote.
 */
export function createSupabaseRepository(url: string, anonKey: string): JournalRepository {
  // The session is the visitor's anonymous login: it must survive reloads.
  // Hash routes (#/jogo/…) are not auth callbacks, so the URL is never parsed.
  const db = createClient(url, anonKey, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false } })

  let voter: Promise<void> | null = null
  /**
   * Makes sure this visitor has an anonymous login, and moves the votes of
   * the id this browser used before logins (if any) to it, once.
   */
  function ensureVoter(): Promise<void> {
    voter ??= (async () => {
      const { data } = await db.auth.getSession()
      if (!data.session) {
        const captchaToken = await getCaptchaToken()
        const { error } = await db.auth.signInAnonymously({ options: { captchaToken } })
        if (error) {
          console.warn('Login anônimo falhou', error)
          throw new RepositoryError('Votação indisponível no momento.', 'unknown')
        }
      }
      const legacy = await storage.getItem(STORAGE_KEYS.voter)
      if (legacy) {
        await check(db.rpc('adopt_votes', { p_old_voter: legacy }))
        await storage.removeItem(STORAGE_KEYS.voter)
      }
    })().catch((error: unknown) => {
      voter = null
      throw error
    })
    return voter
  }

  /**
   * Waits for a saved login to be restored, so a visitor who voted sees their
   * vote. Never creates one: that needs a captcha, and only voting asks for it.
   * (Votes from before logins come back on the visitor's next vote.)
   */
  async function knownVoter() {
    await db.auth.getSession()
  }

  return {
    kind: 'supabase',
    requiresPassword: true,

    async load(): Promise<JournalData> {
      const [games, history] = await Promise.all([
        check(db.from('games').select('data')),
        check(db.from('history').select('data').order('at', { ascending: false }).limit(HISTORY_PAGE)),
      ])
      return {
        games: (games ?? []).map((row) => asGame(row.data)),
        history: (history ?? []).map((row) => row.data as HistoryEntry),
      }
    },

    subscribe(handlers) {
      const channel = db
        .channel('journal')
        .on('postgres_changes', { event: '*', schema: 'public', table: 'games' }, (payload) => {
          if (payload.eventType === 'DELETE') handlers.onGameDeleted(String((payload.old as { id: string }).id))
          else handlers.onGame(asGame((payload.new as { data: Game }).data))
        })
        .on('postgres_changes', { event: '*', schema: 'public', table: 'history' }, (payload) => {
          if (payload.eventType !== 'DELETE') handlers.onHistory((payload.new as { data: HistoryEntry }).data)
        })
        .subscribe()
      return () => void db.removeChannel(channel)
    },

    async login(password) {
      return ((await check(db.rpc('editor_login', { p_password: password }))) as string | null) || null
    },
    async logout(token) {
      await check(db.rpc('editor_logout', { p_token: token }))
    },
    async upsertGame(game, token) {
      await check(db.rpc('upsert_game', { p_token: token, p_game: game }))
    },
    async patchGame(id, patch, token) {
      await check(db.rpc('patch_game', { p_token: token, p_id: id, p_patch: patch }))
    },
    async setRating(id, member, position, token) {
      await check(
        db.rpc('set_rating', {
          p_token: token,
          p_id: id,
          p_member: member,
          p_x: position?.x ?? null,
          p_y: position?.y ?? null,
        }),
      )
    },
    async deleteGame(id, token) {
      await check(db.rpc('delete_game', { p_token: token, p_id: id }))
    },
    async appendHistory(entries, token) {
      if (!entries.length) return
      await check(db.rpc('append_history', { p_token: token, p_entries: entries }))
    },
    async replaceAll(snapshot, token) {
      await check(db.rpc('replace_all', { p_token: token, p_games: snapshot.games, p_history: snapshot.history }))
    },

    async castVote(gameId, position) {
      await ensureVoter()
      await check(db.rpc('cast_vote', { p_game: gameId, p_x: position?.x ?? null, p_y: position?.y ?? null }))
    },
    async voteSummary(gameId) {
      await knownVoter()
      return (await check(db.rpc('vote_summary', { p_game: gameId }))) as VoteSummary
    },

    async loadAwards(year) {
      const row = await check(db.from('awards').select('data').eq('year', year).maybeSingle())
      return normalizeAwards(row?.data)
    },
    async setAwardPick(year, member, category, nominee, token) {
      await check(db.rpc('set_award_pick', { p_token: token, p_year: year, p_member: member, p_category: category, p_nominee: nominee }))
    },
    async setAwardWinner(year, category, nominee, token) {
      await check(db.rpc('set_award_winner', { p_token: token, p_year: year, p_category: category, p_nominee: nominee }))
    },
    async setAwardCovers(year, covers, token) {
      await check(db.rpc('set_award_covers', { p_token: token, p_year: year, p_covers: covers }))
    },
    async castAwardVote(year, category, nominee) {
      await ensureVoter()
      await check(db.rpc('cast_award_vote', { p_year: year, p_category: category, p_nominee: nominee }))
    },
    async awardVotes(year) {
      await knownVoter()
      const raw = (await check(db.rpc('award_votes_summary', { p_year: year }))) as AwardVotes | null
      return { counts: raw?.counts ?? {}, mine: raw?.mine ?? {} }
    },
    async clearPublicVotes(scope, year, token) {
      return ((await check(db.rpc('clear_public_votes', { p_token: token, p_scope: scope, p_year: year }))) as number | null) ?? 0
    },
  }
}
