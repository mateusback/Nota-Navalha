import { useCallback, useEffect, useState } from 'react'
import { renderShareImage, shareFileName } from '@/services/shareImage'
import type { Game } from '@/types'

type State =
  | { status: 'idle' | 'loading' }
  | { status: 'ready'; blob: Blob; url: string }
  | { status: 'error'; error: string }

/** Renders the share card for a game and exposes download / native share. */
export function useShareImage(game: Game | undefined) {
  const [state, setState] = useState<State>({ status: 'idle' })

  useEffect(() => {
    if (!game) {
      setState({ status: 'idle' })
      return
    }
    let cancelled = false
    let url: string | undefined
    setState({ status: 'loading' })
    renderShareImage(game)
      .then((blob) => {
        if (cancelled) return
        url = URL.createObjectURL(blob)
        setState({ status: 'ready', blob, url })
      })
      .catch((error: Error) => !cancelled && setState({ status: 'error', error: error.message }))
    return () => {
      cancelled = true
      if (url) URL.revokeObjectURL(url)
    }
    // Re-render only when the content of the card can change.
  }, [game?.id, game?.updatedAt])

  const fileName = game ? shareFileName(game) : 'falha.png'

  const download = useCallback(() => {
    if (state.status !== 'ready') return
    const link = document.createElement('a')
    link.href = state.url
    link.download = fileName
    link.click()
  }, [fileName, state])

  const file = state.status === 'ready' ? new File([state.blob], fileName, { type: 'image/png' }) : null
  const canShare = !!file && typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] })

  const share = useCallback(async () => {
    if (!file || !canShare) return
    try {
      await navigator.share({ files: [file], title: game?.title })
    } catch {
      // User cancelled the share sheet.
    }
  }, [canShare, file, game?.title])

  return { state, download, share, canShare }
}
