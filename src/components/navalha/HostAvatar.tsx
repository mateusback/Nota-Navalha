import { forwardRef, type HTMLAttributes } from 'react'
import { AVATAR_SIZE } from '@/data/board'
import type { Member } from '@/data/members'
import { cn } from '@/lib/cn'

interface HostAvatarProps extends HTMLAttributes<HTMLSpanElement> {
  member: Member
  size?: number | string
  lifted?: boolean
  muted?: boolean
}

/** A host's face as a die-cut sticker (transparent cut-out with white outline), like the Falha posts. */
export const HostAvatar = forwardRef<HTMLSpanElement, HostAvatarProps>(function HostAvatar(
  { member, size = AVATAR_SIZE, lifted, muted, className, ...props },
  ref,
) {
  return (
    <span ref={ref} className={cn('block select-none', className)} style={{ width: size, height: size }} {...props}>
      <img
        src={member.sticker}
        alt=""
        draggable={false}
        className={cn(
          'size-full object-contain transition-[filter,opacity] duration-300',
          lifted
            ? '[filter:drop-shadow(0_18px_14px_rgb(0_0_0/0.55))_drop-shadow(0_4px_4px_rgb(0_0_0/0.4))]'
            : '[filter:drop-shadow(0_3px_3px_rgb(0_0_0/0.55))]',
          muted && 'opacity-35 [filter:grayscale(1)_drop-shadow(0_2px_2px_rgb(0_0_0/0.4))]',
        )}
      />
    </span>
  )
})
