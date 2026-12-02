import { ExternalLink } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Button, Field, Input } from '@/components/ui'
import { useSettingsStore } from '@/store/useSettingsStore'
import { useUiStore } from '@/store/useUiStore'

export function ApiKeyPanel() {
  const stored = useSettingsStore((s) => s.rawgApiKey)
  const setKey = useSettingsStore((s) => s.setRawgApiKey)
  const toast = useUiStore((s) => s.toast)
  const [value, setValue] = useState(stored)
  const hasBuildKey = Boolean(import.meta.env.VITE_RAWG_API_KEY)

  const onSubmit = (event: FormEvent) => {
    event.preventDefault()
    setKey(value)
    toast(value.trim() ? 'Chave salva' : 'Chave removida', { tone: 'success' })
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <Field
        label="Chave da API RAWG"
        hint={
          <>
            Gratuita em{' '}
            <a href="https://rawg.io/apidocs" target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-ink-300 underline underline-offset-4">
              rawg.io/apidocs <ExternalLink className="size-3" aria-hidden />
            </a>
            . Fica salva só neste navegador.
            {hasBuildKey && ' Este site já tem uma chave padrão; a sua tem prioridade.'}
          </>
        }
      >
        {(id) => (
          <Input id={id} value={value} onChange={(e) => setValue(e.target.value)} placeholder="ex.: 3f2a…" autoComplete="off" spellCheck={false} />
        )}
      </Field>
      <Button type="submit" variant="primary" size="sm" disabled={value === stored}>Salvar chave</Button>
    </form>
  )
}
