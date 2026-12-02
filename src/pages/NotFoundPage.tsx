import { Link } from 'react-router'
import { EmptyState } from '@/components/ui'

export function NotFoundPage() {
  return (
    <EmptyState
      className="mt-24"
      title="Falhou."
      description="Essa página não existe."
      action={<Link to="/" className="text-sm text-ink-200 underline underline-offset-4">Voltar ao início</Link>}
    />
  )
}
