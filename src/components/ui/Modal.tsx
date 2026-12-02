import { AnimatePresence, motion } from 'framer-motion'
import { X } from 'lucide-react'
import { useEffect, useId, useRef, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { cn } from '@/lib/cn'
import { IconButton } from './IconButton'

const FOCUSABLE =
  'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])'

interface ModalProps {
  open: boolean
  onClose: () => void
  title: string
  /** Visually hide the title (still announced by screen readers). */
  hideTitle?: boolean
  size?: 'sm' | 'md' | 'lg' | 'xl'
  /** Align to the top, like a command palette. */
  position?: 'center' | 'top'
  className?: string
  children: ReactNode
}

const SIZES = { sm: 'max-w-md', md: 'max-w-xl', lg: 'max-w-3xl', xl: 'max-w-5xl' }

/** Accessible dialog: portal, focus trap, Escape, scroll lock, focus restore. */
export function Modal({ open, onClose, title, hideTitle, size = 'md', position = 'center', className, children }: ModalProps) {
  return createPortal(
    <AnimatePresence>
      {open && (
        <ModalPanel {...{ onClose, title, hideTitle, size, position, className }}>{children}</ModalPanel>
      )}
    </AnimatePresence>,
    document.body,
  )
}

function ModalPanel({ onClose, title, hideTitle, size = 'md', position, className, children }: Omit<ModalProps, 'open'>) {
  const panelRef = useRef<HTMLDivElement>(null)
  const titleId = useId()
  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose

  useEffect(() => {
    const previouslyFocused = document.activeElement as HTMLElement | null
    const panel = panelRef.current
    const target = panel?.querySelector<HTMLElement>('[data-autofocus]') ?? panel?.querySelector<HTMLElement>(FOCUSABLE)
    target?.focus()

    const html = document.documentElement
    const overflow = html.style.overflow
    html.style.overflow = 'hidden'

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation()
        onCloseRef.current()
        return
      }
      if (event.key !== 'Tab' || !panel) return
      const items = [...panel.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((el) => el.offsetParent !== null)
      if (!items.length) return
      const first = items[0]
      const last = items[items.length - 1]
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      html.style.overflow = overflow
      previouslyFocused?.focus?.()
    }
  }, [])

  return (
    <div
      className={cn(
        'fixed inset-0 z-50 flex justify-center overflow-y-auto p-3 sm:p-6',
        position === 'top' ? 'items-start pt-[12vh]' : 'items-center',
      )}
    >
      <motion.div
        className="fixed inset-0 bg-ink-950/75 backdrop-blur-[6px]"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.25 }}
        onClick={onClose}
        aria-hidden
      />
      <motion.div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={cn('surface grain relative w-full overflow-hidden', SIZES[size], className)}
        style={{ boxShadow: 'var(--shadow-lift)' }}
        initial={{ opacity: 0, y: 14, scale: 0.985 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 8, scale: 0.99 }}
        transition={{ type: 'spring', stiffness: 380, damping: 34 }}
      >
        <h2 id={titleId} className={cn(hideTitle ? 'sr-only' : 'px-6 pt-6 pr-14 text-2xl')}>
          {title}
        </h2>
        <IconButton
          label="Fechar"
          icon={<X />}
          size="sm"
          className="absolute top-4 right-4 z-10 bg-ink-950/40 backdrop-blur"
          onClick={onClose}
        />
        <div className="relative z-[2]">{children}</div>
      </motion.div>
    </div>
  )
}
