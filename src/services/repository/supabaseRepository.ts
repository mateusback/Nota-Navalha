import { createClient, type PostgrestError } from '@supabase/supabase-js'
import { normalizeAwards } from '@/lib/awards'
import type { AwardVotes } from '@/types'
import { normalizeGame } from '@/lib/game'
import type { Game, HistoryEntry, VoteSummary } from '@/types'
import { RepositoryError, type JournalData, type JournalRepository } from './types'

const HISTORY_PAGE = 200

function toError(error: PostgrestError | Error): RepositoryError {
  if ('code' in error && error.code === '28P01') return new RepositoryError('Senha de edição incorreta.', 'invalid-password')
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
 * through RLS and every write goes through password-checked SQL functions
 * (see supabase/schema.sql).
 */
export function createSupabaseRepository(url: string, anonKey: string): JournalRepository {
  const db = createClient(url, anonKey, { auth: { persistSession: false } })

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

    async verifyPassword(password) {
      return Boolean(await check(db.rpc('verify_edit_password', { p_password: password })))
    },
    async upsertGame(game, password) {
      await check(db.rpc('upsert_game', { p_password: password, p_game: game }))
    },
    async patchGame(id, patch, password) {
      await check(db.rpc('patch_game', { p_password: password, p_id: id, p_patch: patch }))
    },
    async setRating(id, member, position, password) {
      await check(
        db.rpc('set_rating', {
          p_password: password,
          p_id: id,
          p_member: member,
          p_x: position?.x ?? null,
          p_y: position?.y ?? null,
        }),
      )
    },
    async deleteGame(id, password) {
      await check(db.rpc('delete_game', { p_password: password, p_id: id }))
    },
    async appendHistory(entries, password) {
      if (!entries.length) return
      await check(db.rpc('append_history', { p_password: password, p_entries: entries }))
    },
    async replaceAll(snapshot, password) {
      await check(db.rpc('replace_all', { p_password: password, p_games: snapshot.games, p_history: snapshot.history }))
    },

    async castVote(gameId, voterId, position) {
      await check(db.rpc('cast_vote', { p_game: gameId, p_voter: voterId, p_x: position?.x ?? null, p_y: position?.y ?? null }))
    },
    async voteSummary(gameId, voterId) {
      return (await check(db.rpc('vote_summary', { p_game: gameId, p_voter: voterId }))) as VoteSummary
    },

    async loadAwards(year) {
      const row = await check(db.from('awards').select('data').eq('year', year).maybeSingle())
      return normalizeAwards(row?.data)
    },
    async setAwardPick(year, member, category, nominee, password) {
      await check(db.rpc('set_award_pick', { p_password: password, p_year: year, p_member: member, p_category: category, p_nominee: nominee }))
    },
    async setAwardWinner(year, category, nominee, password) {
      await check(db.rpc('set_award_winner', { p_password: password, p_year: year, p_category: category, p_nominee: nominee }))
    },
    async setAwardCovers(year, covers, password) {
      await check(db.rpc('set_award_covers', { p_password: password, p_year: year, p_covers: covers }))
    },
    async castAwardVote(year, voterId, category, nominee) {
      await check(db.rpc('cast_award_vote', { p_year: year, p_voter: voterId, p_category: category, p_nominee: nominee }))
    },
    async awardVotes(year, voterId) {
      const raw = (await check(db.rpc('award_votes_summary', { p_year: year, p_voter: voterId }))) as AwardVotes | null
      return { counts: raw?.counts ?? {}, mine: raw?.mine ?? {} }
    },
    async clearPublicVotes(scope, year, password) {
      return ((await check(db.rpc('clear_public_votes', { p_password: password, p_scope: scope, p_year: year }))) as number | null) ?? 0
    },
  }
}
