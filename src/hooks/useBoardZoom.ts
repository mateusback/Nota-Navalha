import { useEffect, type RefObject } from 'react'
import { BOARD_ZOOM, useSettingsStore } from '@/store/useSettingsStore'

/** Ctrl/⌘ + wheel and two-finger pinch zoom on the board's scroll container. */
export function useBoardZoom(containerRef: RefObject<HTMLElement | null>) {
  const zoom = useSettingsStore((s) => s.boardZoom)
  const setZoom = useSettingsStore((s) => s.setBoardZoom)

  useEffect(() => {
    const el = containerRef.current
    if (!el) return
    let pinch: { distance: number; zoom: number } | null = null
    const distance = (t: TouchList) => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY)

    const onWheel = (event: WheelEvent) => {
      if (!event.ctrlKey && !event.metaKey) return
      event.preventDefault()
      const current = useSettingsStore.getState().boardZoom
      setZoom(current * (event.deltaY < 0 ? 1.08 : 0.92))
    }
    const onTouchStart = (event: TouchEvent) => {
      if (event.touches.length === 2) {
        pinch = { distance: distance(event.touches), zoom: useSettingsStore.getState().boardZoom }
      }
    }
    const onTouchMove = (event: TouchEvent) => {
      if (!pinch || event.touches.length !== 2) return
      event.preventDefault()
      setZoom(pinch.zoom * (distance(event.touches) / pinch.distance))
    }
    const onTouchEnd = () => {
      pinch = null
    }

    el.addEventListener('wheel', onWheel, { passive: false })
    el.addEventListener('touchstart', onTouchStart, { passive: true })
    el.addEventListener('touchmove', onTouchMove, { passive: false })
    el.addEventListener('touchend', onTouchEnd)
    return () => {
      el.removeEventListener('wheel', onWheel)
      el.removeEventListener('touchstart', onTouchStart)
      el.removeEventListener('touchmove', onTouchMove)
      el.removeEventListener('touchend', onTouchEnd)
    }
  }, [containerRef, setZoom])

  return {
    zoom,
    zoomIn: () => setZoom(zoom + BOARD_ZOOM.step),
    zoomOut: () => setZoom(zoom - BOARD_ZOOM.step),
    reset: () => setZoom(1),
    canZoomIn: zoom < BOARD_ZOOM.max,
    canZoomOut: zoom > BOARD_ZOOM.min,
  }
}
