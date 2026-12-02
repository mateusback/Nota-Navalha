import { AnimatePresence, motion } from 'framer-motion'
import { Check, CircleAlert, X } from 'lucide-react'
import { useUiStore } from '@/store/useUiStore'

export function Toaster() {
  const toasts = useUiStore((s) => s.toasts)
  const dismiss = useUiStore((s) => s.dismissToast)

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 bottom-5 z-[60] flex flex-col items-center gap-2 px-4"
    >
      <AnimatePresence initial={false}>
        {toasts.map((toast) => (
          <motion.div
            key={toast.id}
            layout
            initial={{ opacity: 0, y: 16, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.97 }}
            transition={{ type: 'spring', stiffness: 420, damping: 34 }}
            className="pointer-events-auto flex max-w-md items-center gap-3 rounded-full border border-white/10 bg-ink-800/95 py-2 pr-2 pl-4 text-sm text-ink-100 shadow-[var(--shadow-lift)] backdrop-blur-md"
            role={toast.tone === 'error' ? 'alert' : 'status'}
          >
            {toast.tone === 'success' && <Check className="size-4 text-forest-300" aria-hidden />}
            {toast.tone === 'error' && <CircleAlert className="size-4 text-danger" aria-hidden />}
            <span className="min-w-0 flex-1">{toast.message}</span>
            {toast.action && (
              <button
                type="button"
                className="rounded-full px-2.5 py-1 text-[13px] font-medium text-forest-300 hover:bg-white/5"
                onClick={() => {
                  toast.action?.onClick()
                  dismiss(toast.id)
                }}
              >
                {toast.action.label}
              </button>
            )}
            <button
              type="button"
              aria-label="Dispensar"
              className="rounded-full p-1.5 text-ink-400 hover:text-ink-100"
              onClick={() => dismiss(toast.id)}
            >
              <X className="size-3.5" />
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  )
}
