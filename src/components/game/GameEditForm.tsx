import { useState, type FormEvent } from 'react'
import { Button, Field, Input, Select, Textarea } from '@/components/ui'
import { MEMBERS, type MemberId } from '@/data/members'
import { isFinished } from '@/data/statuses'
import { todayISO } from '@/lib/format'
import { gradeToPosition, positionToGrade } from '@/lib/grade'
import { useJournalStore } from '@/store/useJournalStore'
import type { Game, GamePatch, Grade } from '@/types'
import { GradePicker } from './GradePicker'
import { StatusPicker } from './StatusPicker'
import { TagInput } from './TagInput'

interface GameEditFormProps {
  game: Game
  onDone: () => void
}

const toNumber = (value: string) => (value.trim() === '' ? undefined : Math.max(0, Number(value)))

/** Edits everything personal about a game. Keeps a local draft until saved. */
export function GameEditForm({ game, onDone }: GameEditFormProps) {
  const updateGame = useJournalStore((s) => s.updateGame)
  const [draft, setDraft] = useState(() => ({
    status: game.status,
    grade: game.position ? positionToGrade(game.position) : null,
    hoursPlayed: game.hoursPlayed?.toString() ?? '',
    estimatedHours: game.estimatedHours?.toString() ?? '',
    completedAt: game.completedAt ?? '',
    comment: game.comment ?? '',
    tags: game.tags,
    promise: game.promise,
  }))
  const set = <K extends keyof typeof draft>(key: K, value: (typeof draft)[K]) =>
    setDraft((d) => ({ ...d, [key]: value }))

  const onSubmit = (event: FormEvent) => {
    event.preventDefault()
    const previousGrade = game.position ? positionToGrade(game.position) : null
    const gradeChanged = JSON.stringify(previousGrade) !== JSON.stringify(draft.grade)
    const patch: GamePatch = {
      status: draft.status,
      hoursPlayed: toNumber(draft.hoursPlayed),
      estimatedHours: toNumber(draft.estimatedHours),
      completedAt: draft.completedAt || (isFinished(draft.status) && !game.completedAt ? todayISO() : undefined),
      comment: draft.comment.trim() || undefined,
      tags: draft.tags,
      promise: draft.promise,
    }
    // Only move the card when the grade actually changed, so a fine-tuned drag position survives.
    if (gradeChanged) patch.position = draft.grade ? gradeToPosition(draft.grade as Grade) : null
    updateGame(game.id, patch)
    onDone()
  }

  return (
    <form onSubmit={onSubmit} className="space-y-6">
      <Field label="Status">{() => <StatusPicker value={draft.status} onChange={(s) => set('status', s)} />}</Field>

      <div className="rounded-xl border border-white/[0.06] bg-ink-950/40 p-4">
        <p className="eyebrow mb-4 text-[10px]">Nota Navalha</p>
        <GradePicker value={draft.grade} onChange={(g) => set('grade', g)} />
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Tempo zerado (h)">
          {(id) => <Input id={id} type="number" min={0} step={0.5} inputMode="decimal" value={draft.hoursPlayed} onChange={(e) => set('hoursPlayed', e.target.value)} />}
        </Field>
        <Field label="Tempo estimado (h)">
          {(id) => <Input id={id} type="number" min={0} step={0.5} inputMode="decimal" value={draft.estimatedHours} onChange={(e) => set('estimatedHours', e.target.value)} />}
        </Field>
        <Field label="Data">
          {(id) => <Input id={id} type="date" value={draft.completedAt} onChange={(e) => set('completedAt', e.target.value)} />}
        </Field>
      </div>

      <Field label="Comentário" hint="Uma frase. A review longa fica na página do jogo.">
        {(id) => <Textarea id={id} rows={3} maxLength={280} value={draft.comment} onChange={(e) => set('comment', e.target.value)} placeholder="O que fica desse jogo?" />}
      </Field>

      <Field label="Tags">{(id) => <TagInput id={id} value={draft.tags} onChange={(t) => set('tags', t)} />}</Field>

      <fieldset className="rounded-xl border border-white/[0.06] p-4">
        <legend className="px-1 text-xs font-medium text-ink-400">Promessa</legend>
        <label className="flex items-center gap-2.5 text-sm text-ink-200">
          <input
            type="checkbox"
            className="size-4 accent-forest-500"
            checked={!!draft.promise}
            onChange={(e) => set('promise', e.target.checked ? { year: new Date().getFullYear() } : null)}
          />
          Faz parte das promessas do ano
        </label>
        {draft.promise && (
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <Field label="Ano">
              {(id) => (
                <Input
                  id={id}
                  type="number"
                  min={2000}
                  max={2100}
                  value={draft.promise?.year ?? ''}
                  onChange={(e) => set('promise', { ...draft.promise!, year: Number(e.target.value) })}
                />
              )}
            </Field>
            <Field label="Quem prometeu">
              {(id) => (
                <Select
                  id={id}
                  value={draft.promise?.member ?? ''}
                  onChange={(e) =>
                    set('promise', { ...draft.promise!, member: (e.target.value || undefined) as MemberId | undefined })
                  }
                >
                  <option value="">Ninguém em especial</option>
                  {MEMBERS.map((m) => (
                    <option key={m.id} value={m.id}>{m.name}</option>
                  ))}
                </Select>
              )}
            </Field>
          </div>
        )}
      </fieldset>

      <div className="flex justify-end gap-2 border-t border-white/[0.06] pt-5">
        <Button variant="ghost" onClick={onDone}>Cancelar</Button>
        <Button type="submit" variant="primary">Salvar</Button>
      </div>
    </form>
  )
}
