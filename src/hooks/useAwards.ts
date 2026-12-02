import { useCallback, useEffect, useRef, useState } from 'react'
import type { MemberId } from '@/data/members'
import { EMPTY_AWARD_VOTES, EMPTY_AWARDS, withChoice } from '@/lib/awards'
import { repository } from '@/services/repository'
import { getEditPassword } from '@/store/useEditorStore'
import { useUiStore } from '@/store/useUiStore'
import type { AwardsState, AwardVotes } from '@/types'
import { getVoterId } from './useVotes'

/**
 * One year of the bolão: the hosts' picks and winners (editors), the public's
 * votes (anyone). Changes show at once and are rolled back if the save fails.
 */
export function useAwards(year: number) {
  const [state, setState] = useState<AwardsState>(EMPTY_AWARDS)
  const [votes, setVotes] = useState<AwardVotes>(EMPTY_AWARD_VOTES)
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading')
  const voter = useRef<string | null>(null)
  const toast = useUiStore((s) => s.toast)

  const refresh = useCallback(async () => {
    try {
      voter.current ??= await getVoterId()
      const [s, v] = await Promise.all([repository.loadAwards(year), repository.awardVotes(year, voter.current)])
      setState(s)
      setVotes(v)
      setStatus('ready')
    } catch {
      setStatus('error')
    }
  }, [year])

  useEffect(() => {
    setStatus('loading')
    void refresh()
    // Others may be picking at the same time: catch up when coming back to the tab.
    const onFocus = () => void refresh()
    window.addEventListener('focus', onFocus)
    return () => window.removeEventListener('focus', onFocus)
  }, [refresh])

  /** Applies a change locally, saves it, and undoes it on failure. */
  const optimistic = useCallback(
    async (next: (s: AwardsState) => AwardsState, save: () => Promise<void>) => {
      let before = EMPTY_AWARDS
      setState((s) => ((before = s), next(s)))
      try {
        await save()
      } catch (error) {
        setState(before)
        toast(`Não foi possível salvar (${(error as Error).message}).`, { tone: 'error' })
      }
    },
    [toast],
  )

  const pick = useCallback(
    (member: MemberId, category: string, nominee: string | null) =>
      optimistic(
        (s) => ({ ...s, picks: { ...s.picks, [member]: withChoice(s.picks[member], category, nominee) } }),
        () => repository.setAwardPick(year, member, category, nominee, getEditPassword()),
      ),
    [optimistic, year],
  )

  const setWinner = useCallback(
    (category: string, nominee: string | null) =>
      optimistic(
        (s) => ({ ...s, winners: withChoice(s.winners, category, nominee) }),
        () => repository.setAwardWinner(year, category, nominee, getEditPassword()),
      ),
    [optimistic, year],
  )

  const saveCovers = useCallback(
    (covers: Record<string, string>) =>
      optimistic((s) => ({ ...s, covers: { ...s.covers, ...covers } }), () => repository.setAwardCovers(year, covers, getEditPassword())),
    [optimistic, year],
  )

  const vote = useCallback(
    async (category: string, nominee: string | null) => {
      const before = votes
      const previous = votes.mine[category]
      // Local tally: move this browser's vote.
      const counts = { ...votes.counts, [category]: { ...votes.counts[category] } }
      if (previous) counts[category][previous] = Math.max(0, (counts[category][previous] ?? 1) - 1)
      if (nominee) counts[category][nominee] = (counts[category][nominee] ?? 0) + 1
      setVotes({ counts, mine: withChoice(votes.mine, category, nominee) })
      try {
        voter.current ??= await getVoterId()
        await repository.castAwardVote(year, voter.current, category, nominee)
      } catch (error) {
        setVotes(before)
        toast(`Voto não registrado (${(error as Error).message}).`, { tone: 'error' })
      }
    },
    [toast, votes, year],
  )

  return { state, votes, status, pick, setWinner, saveCovers, vote, refresh }
}
