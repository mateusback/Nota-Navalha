import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useState } from 'react'
import { IconButton, Modal } from '@/components/ui'
import { resizeImage } from '@/lib/image'

/** Screenshot grid with a keyboard-navigable lightbox. */
export function Screenshots({ images, title }: { images: string[]; title: string }) {
  const [index, setIndex] = useState<number | null>(null)
  if (!images.length) return null

  const step = (delta: number) => setIndex((i) => (i === null ? i : (i + delta + images.length) % images.length))

  return (
    <>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {images.map((src, i) => (
          <li key={src}>
            <button
              type="button"
              onClick={() => setIndex(i)}
              className="group block w-full overflow-hidden rounded-xl border border-white/[0.06]"
              aria-label={`Abrir screenshot ${i + 1} de ${title}`}
            >
              <img
                src={resizeImage(src, 640)}
                alt=""
                loading="lazy"
                className="aspect-video w-full object-cover transition-transform duration-700 ease-(--ease-editorial) group-hover:scale-[1.04]"
              />
            </button>
          </li>
        ))}
      </ul>

      <Modal open={index !== null} onClose={() => setIndex(null)} title={`Screenshot de ${title}`} hideTitle size="xl">
        {index !== null && (
          <div
            className="relative bg-ink-950"
            onKeyDown={(e) => {
              if (e.key === 'ArrowRight') step(1)
              if (e.key === 'ArrowLeft') step(-1)
            }}
          >
            <img src={resizeImage(images[index], 1920)} alt={`Screenshot ${index + 1} de ${images.length}`} className="max-h-[80vh] w-full object-contain" />
            {images.length > 1 && (
              <div className="absolute inset-x-0 bottom-4 flex items-center justify-center gap-3">
                <IconButton label="Anterior" icon={<ChevronLeft />} variant="outline" className="bg-ink-950/60 backdrop-blur" onClick={() => step(-1)} />
                <span className="text-xs text-ink-300 tabular-nums">{index + 1} / {images.length}</span>
                <IconButton label="Próxima" icon={<ChevronRight />} variant="outline" className="bg-ink-950/60 backdrop-blur" onClick={() => step(1)} />
              </div>
            )}
          </div>
        )}
      </Modal>
    </>
  )
}
