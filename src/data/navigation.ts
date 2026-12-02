export interface NavItem {
  to: string
  label: string
  /** Single-key shortcut (when no input is focused). */
  hotkey: string
}

export const NAV_ITEMS: readonly NavItem[] = [
  { to: '/', label: 'Home', hotkey: '1' },
  { to: '/nota-navalha', label: 'Nota Navalha', hotkey: '2' },
  { to: '/promessas', label: 'Promessas', hotkey: '3' },
  { to: '/biblioteca', label: 'Biblioteca', hotkey: '4' },
  { to: '/bolao', label: 'Bolão', hotkey: '5' },
  { to: '/sobre', label: 'Sobre', hotkey: '6' },
]
