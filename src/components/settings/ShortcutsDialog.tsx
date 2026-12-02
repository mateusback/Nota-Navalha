import { Kbd, Modal } from '@/components/ui'
import { SHORTCUTS } from '@/data/shortcuts'
import { useUiStore } from '@/store/useUiStore'

export function ShortcutsList() {
  return (
    <dl className="divide-y divide-white/[0.05]">
      {SHORTCUTS.map((s) => (
        <div key={s.description} className="flex items-center justify-between gap-6 py-3">
          <dt className="text-sm text-ink-300">{s.description}</dt>
          <dd className="flex shrink-0 gap-1">
            {s.keys.map((k, i) => (k === '–' ? <span key={i} className="px-0.5 text-ink-500">–</span> : <Kbd key={i}>{k}</Kbd>))}
          </dd>
        </div>
      ))}
    </dl>
  )
}

export function ShortcutsDialog() {
  const open = useUiStore((s) => s.shortcutsOpen)
  const setOpen = useUiStore((s) => s.setShortcutsOpen)
  return (
    <Modal open={open} onClose={() => setOpen(false)} title="Atalhos" size="sm">
      <div className="px-6 pt-2 pb-5">
        <ShortcutsList />
      </div>
    </Modal>
  )
}
