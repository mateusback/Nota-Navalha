import { LockKeyhole, LockKeyholeOpen } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Button, Field, Input, Modal } from '@/components/ui'
import { RepositoryError } from '@/services/repository'
import { useEditorStore } from '@/store/useEditorStore'
import { useUiStore } from '@/store/useUiStore'

/** Unlock / lock the shared edit mode. The password is checked by the backend. */
export function EditModeDialog() {
  const open = useUiStore((s) => s.editModeOpen)
  const setOpen = useUiStore((s) => s.setEditModeOpen)
  const unlocked = useEditorStore((s) => s.token !== '')
  return (
    <Modal open={open} onClose={() => setOpen(false)} title={unlocked ? 'Modo edição ativo' : 'Modo edição'} size="sm">
      {unlocked ? <LockForm onDone={() => setOpen(false)} /> : <UnlockForm onDone={() => setOpen(false)} />}
    </Modal>
  )
}

function UnlockForm({ onDone }: { onDone: () => void }) {
  const unlock = useEditorStore((s) => s.unlock)
  const toast = useUiStore((s) => s.toast)
  const [password, setPassword] = useState('')
  const [state, setState] = useState<'idle' | 'checking' | 'wrong' | 'locked' | 'error'>('idle')

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault()
    setState('checking')
    try {
      if (await unlock(password)) {
        toast('Modo edição ativado', { tone: 'success' })
        onDone()
      } else setState('wrong')
    } catch (error) {
      setState(error instanceof RepositoryError && error.code === 'too-many-attempts' ? 'locked' : 'error')
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-5 px-6 pt-3 pb-6">
      <p className="text-sm leading-relaxed text-ink-400">
        Para mover as fotos dos apresentadores e editar jogos, promessas e reviews. Visitantes só veem e votam.
      </p>
      <Field
        label="Senha de edição"
        hint={state === 'wrong' ? 'Senha incorreta.' : state === 'locked' ? 'Muitas tentativas. Espere alguns minutos.' : state === 'error' ? 'Sem conexão. Tente de novo.' : 'Fica salva neste navegador até você sair.'}
      >
        {(id) => (
          <Input
            id={id}
            data-autofocus
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => {
              setPassword(e.target.value)
              setState('idle')
            }}
            aria-invalid={state === 'wrong'}
          />
        )}
      </Field>
      <div className="flex justify-end">
        <Button type="submit" variant="primary" icon={<LockKeyholeOpen />} disabled={!password || state === 'checking'}>
          {state === 'checking' ? 'Verificando…' : 'Entrar'}
        </Button>
      </div>
    </form>
  )
}

function LockForm({ onDone }: { onDone: () => void }) {
  const lock = useEditorStore((s) => s.lock)
  return (
    <div className="space-y-5 px-6 pt-3 pb-6">
      <p className="text-sm text-ink-400">Você pode mover as fotos e editar o diário neste navegador.</p>
      <div className="flex justify-end">
        <Button
          icon={<LockKeyhole />}
          onClick={() => {
            lock()
            onDone()
          }}
        >
          Sair do modo edição
        </Button>
      </div>
    </div>
  )
}
