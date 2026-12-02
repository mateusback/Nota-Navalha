import { Volume2, VolumeX } from 'lucide-react'
import { useSyncExternalStore } from 'react'
import { isMuted, setMuted, sfx, subscribeMuted } from '@/lib/sfx'

/** Turns the board's sound effects on and off (remembered in this browser). */
export function SoundToggle() {
  const muted = useSyncExternalStore(subscribeMuted, isMuted, () => false)
  return (
    <button
      type="button"
      aria-pressed={!muted}
      onClick={() => {
        setMuted(!muted)
        if (muted) sfx.pick()
      }}
      title={muted ? 'Ligar os sons' : 'Desligar os sons'}
      aria-label={muted ? 'Ligar os sons' : 'Desligar os sons'}
      className="inline-flex size-8 items-center justify-center rounded-full border border-white/10 text-ink-300 transition-colors hover:text-ink-100"
    >
      {muted ? <VolumeX className="size-3.5" aria-hidden /> : <Volume2 className="size-3.5" aria-hidden />}
    </button>
  )
}
