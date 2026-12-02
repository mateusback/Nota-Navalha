export interface ShortcutDoc {
  keys: string[]
  description: string
}

export const SHORTCUTS: readonly ShortcutDoc[] = [
  { keys: ['Ctrl', 'K'], description: 'Buscar jogos e navegar' },
  { keys: ['N'], description: 'Adicionar jogo (modo edição)' },
  { keys: ['[', ']'], description: 'Jogo anterior / próximo na Nota Navalha' },
  { keys: ['1', '–', '5'], description: 'Ir para Home, Navalha, Promessas, Biblioteca, Sobre' },
  { keys: ['?'], description: 'Mostrar atalhos' },
  { keys: ['←', '↑', '→', '↓'], description: 'Mover a foto focada uma casa (modo edição)' },
  { keys: ['Del'], description: 'Tirar a nota da foto focada' },
  { keys: ['Esc'], description: 'Fechar janelas' },
]
