/** Axis copy for the Nota Navalha board, as in the original Falha chart. */
export const BOARD_AXES = {
  top: 'Bom',
  bottom: 'Ruim',
  left: 'Desinteressante',
  right: 'Interessante',
} as const

export const BOARD_SIZE = 10

/** Size of a game card on the board (px). The cover centre is the card's anchor. */
export const BOARD_CARD = {
  width: 96,
  coverHeight: 54,
} as const

/** Diameter (px) of a host avatar sticker on the board. */
export const AVATAR_SIZE = 52
