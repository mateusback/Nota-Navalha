import Markdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { cn } from '@/lib/cn'

/** Renders a review with the editorial prose styles. Raw HTML is never rendered. */
export function MarkdownView({ source, className }: { source: string; className?: string }) {
  return (
    <div className={cn('prose-falha', className)}>
      <Markdown
        remarkPlugins={[remarkGfm]}
        components={{ a: ({ node: _node, ...props }) => <a {...props} target="_blank" rel="noreferrer" /> }}
      >
        {source}
      </Markdown>
    </div>
  )
}
