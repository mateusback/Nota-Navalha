import { motion } from 'framer-motion'
import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { Cover } from '@/components/ui'
import { STATUS_BY_ID } from '@/data/statuses'
import type { Game } from '@/types'
import { BigWordmark } from './BoardGrid'

interface NavalhaPosterProps {
  game?: Game
  /** The board (and whatever sits on it). */
  children: ReactNode
}

/** The Nota Navalha post: grey concrete, "NOTA NAVALHA" tab, the board, and the game's banner below. */
export function NavalhaPoster({ game, children }: NavalhaPosterProps) {
  return (
    <div className="concrete relative mx-auto w-full max-w-[780px] overflow-hidden rounded-[10px] px-[max(7%,30px)] pt-[max(10%,44px)] pb-[6%] shadow-[0_40px_80px_-30px_rgb(0_0_0/0.9)] [container-type:inline-size]">
      <BigWordmark className="opacity-[0.13] mix-blend-overlay" />
      <h2 className="poster-tab absolute top-[2.4%] left-[4%] z-[2] text-[max(16px,4.6cqw)] leading-tight">
        Nota Navalha
      </h2>

      <div className="relative">{children}</div>

      {game ? (
        <motion.div
          key={game.id}
          className="relative mx-auto mt-[8%] w-[56%]"
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
        >
          <span className="poster-tab absolute right-0 bottom-full text-[max(10px,2.3cqw)]">
            {STATUS_BY_ID[game.status].label}
          </span>
          <Link
            to={`/jogo/${game.id}`}
            className="group block bg-[#2d2f30] p-[1.4cqw] shadow-[0_20px_40px_-14px_rgb(0_0_0/0.8)]"
            aria-label={`Página de ${game.title}`}
          >
            <Cover
              src={game.bannerUrl ?? game.coverUrl}
              title={game.title}
              width={1280}
              className="aspect-[16/9] rounded-none [&_img]:transition-transform [&_img]:duration-700 group-hover:[&_img]:scale-[1.04]"
            />
          </Link>
        </motion.div>
      ) : (
        <div className="relative mx-auto mt-[8%] flex aspect-[16/9] w-[56%] items-center justify-center border-2 border-dashed border-white/25 text-center font-[family-name:var(--font-display)] text-[max(12px,2.6cqw)] tracking-wide text-white/60 uppercase">
          Um jogo aí
        </div>
      )}
    </div>
  )
}
