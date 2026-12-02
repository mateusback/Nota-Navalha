import { useNavigate } from 'react-router'
import { useShallow } from 'zustand/react/shallow'
import { NAV_ITEMS } from '@/data/navigation'
import { useCanEdit } from '@/store/useEditorStore'
import { useUiStore } from '@/store/useUiStore'
import { useHotkeys, type Hotkey } from './useHotkeys'

/** App-wide keyboard shortcuts. Mounted once by the layout. */
export function useGlobalShortcuts(): void {
  const navigate = useNavigate()
  const { dialogOpen, commandOpen, setCommandOpen, openAddGame, setShortcutsOpen } = useUiStore(
    useShallow((s) => ({
      dialogOpen: s.commandOpen || s.addGame.open || s.shortcutsOpen || s.editModeOpen || !!s.shareGameId,
      commandOpen: s.commandOpen,
      setCommandOpen: s.setCommandOpen,
      openAddGame: s.openAddGame,
      setShortcutsOpen: s.setShortcutsOpen,
    })),
  )

  const canEdit = useCanEdit()

  const hotkeys: Hotkey[] = [
    { key: 'k', mod: true, allowInInputs: true, handler: () => setCommandOpen(!commandOpen) },
  ]
  if (!dialogOpen) {
    hotkeys.push(
      { key: '?', handler: () => setShortcutsOpen(true) },
      ...(canEdit ? [{ key: 'n', handler: () => openAddGame() }] : []),
      ...NAV_ITEMS.map((item) => ({ key: item.hotkey, handler: () => navigate(item.to) })),
    )
  }
  useHotkeys(hotkeys)
}
