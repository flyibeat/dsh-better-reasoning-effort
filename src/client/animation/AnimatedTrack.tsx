// Adapted from HanaAyane/dsh-reasoning-effort v1.0.2 (MIT). See LICENSE-HanaAyane.
import { useLayoutEffect, useRef, useSyncExternalStore, type CSSProperties, type ReactElement } from 'react'
import { animateTrack, type TrackState } from './animate.js'
import {
  detectModelRunner, RUNNER_DRAG_LOOP_MS, RUNNER_LOOP_MS, RUNNER_SIZE,
  runnerSprites, runnerStore, sliderAppearance,
} from './runners.js'

interface TrackProps {
  progress: number
  dragging: boolean
  peak: boolean
  model?: string
  modelName?: string
  provider?: string
  title?: string
  busy?: boolean
  error?: string | null
  children: ReactElement
}

/** Only the input owner selects a model or effort; the track is presentation only. */
export function AnimatedTrack(props: TrackProps) {
  const { dragging, busy, error, model, modelName, provider, children } = props
  const preference = useSyncExternalStore(runnerStore.subscribe, runnerStore.getSnapshot)
  const size = useSyncExternalStore(runnerStore.subscribe, runnerStore.getSize)
  const variant = useSyncExternalStore(runnerStore.subscribe, runnerStore.getDeepSeekDefault)
  const { family, runner } = sliderAppearance(preference, detectModelRunner(model, modelName, provider, variant))
  const scale = runner ? size / RUNNER_SIZE.baseline : 1
  const progress = Math.max(0, Math.min(1, props.progress))
  const canvas = useRef<HTMLCanvasElement>(null)
  const overlay = useRef<HTMLCanvasElement>(null)
  const knob = useRef<HTMLSpanElement>(null)
  const state = useRef<TrackState>({ progress, family, runner, scale, dragging })
  const animation = useRef<ReturnType<typeof animateTrack>>(undefined)

  useLayoutEffect(() => {
    state.current = { progress, family, runner, scale, dragging }
    animation.current?.redraw()
  }, [progress, family, runner, scale, dragging])
  useLayoutEffect(() => {
    if (!canvas.current) return
    const binding = animateTrack(canvas.current, overlay.current, state)
    animation.current = binding
    return () => { binding?.dispose(); animation.current = undefined }
  }, [runner])
  useLayoutEffect(() => {
    const element = knob.current
    if (!element?.getAnimations || !runner) return
    const update = () => {
      const cycle = element.getAnimations().find(item =>
        'animationName' in item && item.animationName === 'bre-runner-cycle')
      cycle?.updatePlaybackRate?.(dragging ? RUNNER_LOOP_MS / RUNNER_DRAG_LOOP_MS : 1)
    }
    update()
    const motion = window.matchMedia?.('(prefers-reduced-motion: reduce)')
    motion?.addEventListener?.('change', update)
    return () => { motion?.removeEventListener?.('change', update) }
  }, [runner, dragging])

  const sprite = runner && runnerSprites[runner]
  const cls = ['bre-effort', runner && 'is-chibi', dragging && 'is-dragging', busy && 'is-busy', error && 'is-error']
  return (
    <div className={cls.filter(Boolean).join(' ')} title={props.title} data-bre-runner={runner} data-bre-theme={family}
      style={{ '--bre-runner-scale': scale } as CSSProperties}>
      <div className="bre-effort-slider" data-top={props.peak || undefined}
        style={{ '--bre-progress': `${progress * 100}%` } as CSSProperties}>
        <div className="bre-effort-track" aria-hidden="true" />
        <div className="bre-effort-fx" aria-hidden="true">
          <canvas ref={canvas} className="bre-effort-canvas" />
          {runner && runner !== 'deepseek-winter' && <canvas ref={overlay} className="bre-effort-speed-canvas" />}
          <span className="bre-effort-flare" />
        </div>
        {runner === 'deepseek-winter' && <canvas ref={overlay} className="bre-effort-snow-canvas" aria-hidden="true" />}
        {children}
        <span ref={knob} className="bre-effort-knob" aria-hidden="true" style={sprite ? {
          backgroundImage: `url("${sprite.image}")`, '--bre-runner-frames': sprite.frames,
        } as CSSProperties : undefined} />
      </div>
      {error && <span className="bre-effort-sr" role="status">{error}</span>}
    </div>
  )
}
