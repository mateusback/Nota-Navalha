import andre from '@/assets/members/andre.jpg'
import falha from '@/assets/members/falha.jpg'
import jota from '@/assets/members/jota.jpg'

export interface Member {
  id: string
  name: string
  avatar: string
}

/** Hosts shown on promises. Add a new one here and drop the image in assets/members. */
export const MEMBERS = [
  { id: 'andre', name: 'André', avatar: andre },
  { id: 'jota', name: 'Jota', avatar: jota },
  { id: 'falha', name: 'Falha', avatar: falha },
] as const satisfies readonly Member[]

export type MemberId = (typeof MEMBERS)[number]['id']

export function getMember(id: string | undefined): Member | undefined {
  return MEMBERS.find((m) => m.id === id)
}
