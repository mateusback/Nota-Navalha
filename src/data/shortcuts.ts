export interface ShortcutDoc {
  keys: string[]
  description: string
}

export const SHORTCUTS: readonly ShortcutDoc[] = [
  { keys: ['Ctrl', 'K'], description: 'Buscar jogos e navegar' },
  { keys: ['N'], description: 'Adicionar jogo' },
  { keys: ['1', '–', '5'], description: 'Ir para Home, Navalha, Promessas, Biblioteca, Sobre' },
  { keys: ['?'], description: 'Mostrar atalhos' },
  { keys: ['←', '↑', '→', '↓'], description: 'Mover jogo focado na Nota Navalha' },
  { keys: ['Del'], description: 'Tirar jogo focado do gráfico' },
  { keys: ['Esc'], description: 'Fechar janelas' },
]
