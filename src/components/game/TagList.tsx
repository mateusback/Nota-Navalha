import { cn } from '@/lib/cn'

export function TagList({ tags, className }: { tags: string[]; className?: string }) {
  if (!tags.length) return null
  return (
    <ul className={cn('flex flex-wrap gap-1.5', className)} aria-label="Tags">
      {tags.map((tag) => (
        <li key={tag} className="rounded-full border border-white/[0.08] px-2.5 py-0.5 text-xs text-ink-300">
          #{tag}
        </li>
      ))}
    </ul>
  )
}
