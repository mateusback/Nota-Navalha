import { motion } from 'framer-motion'
import { Heart } from 'lucide-react'
import { cn } from '@/lib/cn'
import { useJournalStore } from '@/store/useJournalStore'
import type { Game } from '@/types'

export function FavoriteButton({ game, className }: { game: Game; className?: string }) {
  const updateGame = useJournalStore((s) => s.updateGame)
  return (
    <motion.button
      type="button"
      whileTap={{ scale: 0.82 }}
      aria-pressed={game.favorite}
      aria-label={game.favorite ? 'Remover dos favoritos' : 'Favoritar'}
      title={game.favorite ? 'Remover dos favoritos' : 'Favoritar'}
      onClick={(event) => {
        event.preventDefault()
        event.stopPropagation()
        updateGame(game.id, { favorite: !game.favorite })
      }}
      className={cn(
        'inline-flex size-8 items-center justify-center rounded-full bg-ink-950/60 text-ink-200 backdrop-blur-md transition-colors hover:text-ink-100',
        className,
      )}
    >
      <Heart className={cn('size-4', game.favorite && 'fill-paper text-paper')} aria-hidden />
    </motion.button>
  )
}
