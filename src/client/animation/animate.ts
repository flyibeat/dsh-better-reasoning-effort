// Adapted from HanaAyane/dsh-reasoning-effort v1.0.2 (MIT). See LICENSE-HanaAyane.
import { drawRadiation } from './radiation.js'
import { drawRunningSpeedLinesOverlay, drawWinterSnowOverlay } from './runner-trail.js'
import type { RunnerFamily, RunnerId } from './runners.js'

export interface TrackState {
  progress: number
  dragging: boolean
  family: RunnerFamily
  runner?: RunnerId
  scale: number
}

/** Bind one visible track. Only resize handlers measure layout, never the frame loop. */
export function animateTrack(canvas: HTMLCanvasElement, overlay: HTMLCanvasElement | null, state: { current: TrackState }) {
  const context = canvas.getContext('2d')
  if (!context) return
  const extra = overlay?.getContext('2d')
  const motion = window.matchMedia?.('(prefers-reduced-motion: reduce)')
  let width = 0, height = 0, ow = 0, oh = 0
  let time = 0, waveTime = 0, particleDistance = 0, dragAmount = 0
  let last = performance.now()
  let frame: number | undefined
  let visible = true, disposed = false
  const draw = (now: number) => {
    const { progress, dragging, family, runner, scale } = state.current
    const elapsed = motion?.matches || !runner ? 0 : Math.min(50, Math.max(0, now - last))
    last = now
    const next = motion?.matches ? 0 : Math.min(1, Math.max(0, dragAmount + elapsed / (dragging ? 75 : -220)))
    const speed = (dragAmount + next) / 2
    time += elapsed
    waveTime += elapsed * (1.16 + 2 * speed)
    particleDistance += elapsed * (0.092 + 0.12 * speed)
    dragAmount = next
    drawRadiation(context, width, height, { progress, time, waveTime, particleDistance, dragAmount, family, chibi: !!runner, runner })
    if (!extra || !runner) return
    const head = progress * width
    const anchor = Math.max(10, Math.min(head, width - 10))
    const dark = document.body.hasAttribute('data-ds-dark-theme')
    if (runner === 'deepseek-winter') {
      const pad = (ow - width) / 2
      drawWinterSnowOverlay(extra, ow, oh, head + pad, anchor + pad, time, particleDistance, dragAmount, dark)
    } else {
      drawRunningSpeedLinesOverlay(extra, ow, oh, head, anchor, family, time, particleDistance, dragAmount, dark, scale)
    }
  }

  const stop = () => {
    if (frame !== undefined) window.cancelAnimationFrame(frame)
    frame = undefined
  }
  const paint = (now: number) => {
    frame = undefined
    if (disposed || !visible || document.hidden || width <= 0 || height <= 0) return
    draw(now)
    if (!motion?.matches && state.current.runner && state.current.progress > 0 && typeof window.requestAnimationFrame === 'function') {
      frame = window.requestAnimationFrame(paint)
    }
  }
  const redraw = () => {
    if (frame === undefined) paint(performance.now())
  }
  const refresh = () => {
    stop()
    last = performance.now()
    redraw()
  }
  const resize = () => {
    const bounds = canvas.getBoundingClientRect()
    width = bounds.width
    height = bounds.height
    if (width <= 0 || height <= 0) { stop(); return }
    const dpr = window.devicePixelRatio || 1
    const ratio = Math.min(dpr, 2)
    canvas.width = Math.max(1, Math.round(width * ratio))
    canvas.height = Math.max(1, Math.round(height * ratio))
    context.setTransform(ratio, 0, 0, ratio, 0, 0)
    if (overlay && extra) {
      const outer = overlay.getBoundingClientRect()
      ow = outer.width
      oh = outer.height
      const factor = Math.max(2, Math.min(dpr, 3))
      overlay.width = Math.max(1, Math.round(ow * factor))
      overlay.height = Math.max(1, Math.round(oh * factor))
      extra.setTransform(factor, 0, 0, factor, 0, 0)
    }
    refresh()
  }
  const resizer = typeof ResizeObserver === 'function' ? new ResizeObserver(resize) : undefined
  resizer?.observe(canvas)
  const viewport = typeof IntersectionObserver === 'function' ? new IntersectionObserver(entries => {
    visible = entries.at(-1)?.isIntersecting ?? false
    refresh()
  }) : undefined
  viewport?.observe(canvas)
  const theme = new MutationObserver(redraw)
  theme.observe(document.body, { attributes: true, attributeFilter: ['data-ds-dark-theme'] })
  motion?.addEventListener?.('change', refresh)
  document.addEventListener('visibilitychange', refresh)
  resize()
  const dispose = () => {
    disposed = true
    stop()
    resizer?.disconnect()
    viewport?.disconnect()
    theme.disconnect()
    motion?.removeEventListener?.('change', refresh)
    document.removeEventListener('visibilitychange', refresh)
  }
  return { redraw, dispose }
}
