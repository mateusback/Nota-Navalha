import { Download, Upload } from 'lucide-react'
import { useRef } from 'react'
import { Button } from '@/components/ui'
import { useBackup } from '@/hooks/useBackup'

export function BackupPanel({ canImport }: { canImport: boolean }) {
  const { exportJson, importJson } = useBackup()
  const fileRef = useRef<HTMLInputElement>(null)

  return (
    <div className="flex flex-wrap gap-2">
      <Button icon={<Download />} onClick={exportJson}>Exportar JSON</Button>
      {canImport && <Button icon={<Upload />} onClick={() => fileRef.current?.click()}>Importar JSON</Button>}
      <input
        ref={fileRef}
        type="file"
        accept="application/json,.json"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0]
          if (file) void importJson(file)
          e.target.value = ''
        }}
      />
    </div>
  )
}
