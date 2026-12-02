import { forwardRef, type HTMLAttributes } from 'react'
import { AVATAR_SIZE } from '@/data/board'
import type { Member } from '@/data/members'
import { cn } from '@/lib/cn'

interface HostAvatarProps extends HTMLAttributes<HTMLSpanElement> {
  member: Member
  size?: number
  lifted?: boolean
  muted?: boolean
}

/** A host's face as a die-cut sticker, like the Falha artwork. */
export const HostAvatar = forwardRef<HTMLSpanElement, HostAvatarProps>(function HostAvatar(
  { member, size = AVATAR_SIZE, lifted, muted, className, ...props },
  ref,
) {
  return (
    <span
      ref={ref}
      className={cn(
        'block overflow-hidden rounded-full border-[3px] border-paper bg-ink-800 transition-[box-shadow,filter,opacity] duration-300',
        lifted ? 'shadow-[0_20px_36px_-10px_rgb(0_0_0/0.9)]' : 'shadow-[0_6px_14px_-4px_rgb(0_0_0/0.8)]',
        muted && 'opacity-30 grayscale',
        className,
      )}
      style={{ width: size, height: size }}
      {...props}
    >
      <img src={member.avatar} alt="" draggable={false} className="size-full scale-[1.35] object-cover" />
    </span>
  )
})
