import andre from '@/assets/members/andre.webp'
import falha from '@/assets/members/falha.webp'
import jota from '@/assets/members/jota.webp'
import andreSticker from '@/assets/stickers/andre.webp'
import falhaSticker from '@/assets/stickers/falha.webp'
import jotaSticker from '@/assets/stickers/jota.webp'

export interface Member {
  id: string
  name: string
  avatar: string
  /** Die-cut face with a transparent background, used on the boards. */
  sticker: string
}

/** Hosts shown on promises. Add a new one here and drop the image in assets/members. */
export const MEMBERS = [
  { id: 'andre', name: 'André', avatar: andre, sticker: andreSticker },
  { id: 'jota', name: 'Jota', avatar: jota, sticker: jotaSticker },
  { id: 'falha', name: 'Back', avatar: falha, sticker: falhaSticker },
] as const satisfies readonly Member[]

export type MemberId = (typeof MEMBERS)[number]['id']

export function getMember(id: string | undefined): Member | undefined {
  return MEMBERS.find((m) => m.id === id)
}
