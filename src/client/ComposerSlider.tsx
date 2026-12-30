/**
 * The reasoning-effort slider contributed to the OFFICIAL composer model
 * menu. The official seat keeps its own trigger — the "model · effort" display
 * at the composer's bottom-right stays untouched — and this slider is mounted
 * by the DOM injector inside the seat's open menu (the popover is the part the
 * plugin is allowed to change).
 *
 * The animated surface comes from HanaAyane/dsh-reasoning-effort v1.0.2
 * (MIT); selection, session memory and the single popover stay here.
 *
 * The control follows DSH's own session model-selection contract: the shared
 * per-session directory supplies the current route and its adapter-owned
 * effort metadata, and selecting a level submits the complete selection the
 * same way the official list rows do, so both surfaces stay in sync.
 *
 * @module dsh-better-reasoning-effort/client/ComposerSlider
 */
import { useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react'
import { AnimatedTrack } from './animation/AnimatedTrack.js'
import type { KeyboardEvent as ReactKeyboardEvent, ReactNode } from 'react'
import { selectRefusalMessage } from './effort-memory.js'
import type {
  DirectoryCurrentLike,
  EffortLevelLike,
  ModelDirectoryLike,
  ModelDirectoryStateLike,
} from './types.js'

/** Whether the model exposes at least two effort levels (a slider is meaningful only then). */
export function sliderLevels(state: ModelDirectoryStateLike): readonly EffortLevelLike[] {
  if (state.current === null) return []
  const group = state.groups.find(candidate => candidate.id === state.current?.provider)
  const model = group?.models.find(candidate => candidate.id === state.current?.model)
  const efforts = model?.reasoning?.efforts
  return efforts !== undefined && efforts.length >= 2 ? efforts : []
}

/** The current model of a directory snapshot. */
export function currentModelOf(state: ModelDirectoryStateLike): DirectoryCurrentLike | null {
  return state.current
}

/**
 * Level index the slider should rest at: the session's current effort when
 * the model still offers it, else the adapter default, else the middle level.
 */
export function effectiveEffortIndex(
  levels: readonly EffortLevelLike[],
  state: ModelDirectoryStateLike,
): number {
  const model = currentModelOf(state)
  const current = levels.findIndex(level => level.id === model?.reasoningEffort)
  if (current >= 0) return current
  const group = state.groups.find(candidate => candidate.id === model?.provider)
  const fallback = group?.models.find(candidate => candidate.id === model?.model)
    ?.reasoning?.defaultEffort
  const at = fallback === undefined ? -1 : levels.findIndex(level => level.id === fallback)
  if (at >= 0) return at
  return Math.floor((levels.length - 1) / 2)
}

/** Props of {@link ComposerSlider}. */
export interface ComposerSliderProps {
  /** The session's shared model directory (load + select ride the official seam). */
  directory: ModelDirectoryLike
  /** Localized copy (the plugin's bound translator). */
  t: (key: string, params?: Record<string, string | number>) => string
  /** Open the official model list (upstream's row function); injected by the mount. */
  pickModel?: () => void
}

/** The exact selection a pointer gesture started on, not a mutable menu index. */
function targetOf(state: ModelDirectoryStateLike): string {
  const current = state.current
  return JSON.stringify([current?.provider, current?.model, current?.reasoningEffort,
    sliderLevels(state).map(level => level.id)])
}

/**
 * Render the upstream visual slider for the current model. The draft index is
 * held locally so dragging never flickers against the store; the commit
 * travels through {@link ModelDirectoryLike.select} (optimistic, rolled back
 * on refusal).
 */
export function ComposerSlider(props: ComposerSliderProps): ReactNode {
  const { directory, t } = props
  const state = useSyncExternalStore(
    (notify: () => void) => directory.store.subscribe(notify),
    () => directory.store.getSnapshot(),
  )
  const levels = sliderLevels(state)
  const [preview, setPreview] = useState(() => effectiveEffortIndex(levels, state))
  const gesture = useRef<string | undefined>(undefined)
  const [committing, setCommitting] = useState(false)
  const [dragging, setDragging] = useState(false)
  const [localError, setLocalError] = useState<string | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const resumeFocus = useRef<HTMLElement | null>(null)
  const committedRef = useRef('')
  const committingRef = useRef(false)
  const previewRef = useRef(0)
  const draggingRef = useRef(false)
  const pointerActiveRef = useRef(false)
  const activePointerIdRef = useRef<number | null>(null)
  const globalPointerMoveRef = useRef<((event: PointerEvent) => void) | null>(null)
  const globalPointerEndRef = useRef<((event: PointerEvent) => void) | null>(null)
  const globalPointerCancelRef = useRef<((event: PointerEvent) => void) | null>(null)
  const available = state.current !== null && levels.length >= 2
  const busy = committing || state.status === 'selecting'
  const error = localError ?? state.error

  // The native card closes when focus leaves it. Only hand focus back if the
  // user is still on our temporary focus target once the input is enabled.
  useLayoutEffect(() => {
    const menu = resumeFocus.current
    if (busy || !menu) return
    resumeFocus.current = null
    if (document.activeElement === menu && menu.isConnected) inputRef.current?.focus({ preventScroll: true })
  })

  useLayoutEffect(() => {
    if (draggingRef.current && gesture.current !== targetOf(state)) {
      gesture.current = undefined
      pointerActiveRef.current = false
      activePointerIdRef.current = null
      draggingRef.current = false
      setDragging(false)
    }
    if (!available || committingRef.current || draggingRef.current) return
    const index = effectiveEffortIndex(levels, state)
    committedRef.current = levels[index]?.id ?? ''
    previewRef.current = index
    setPreview(index)
    setLocalError(null)
  }, [available, levels, state])

  useEffect(() => {
    directory.load().catch(() => undefined)
  }, [directory])

  const effortIndex = (levels: readonly EffortLevelLike[], id: string | undefined): number => {
    return levels.findIndex((level) => level.id === id)
  }

  /** Snap pointer/range coordinates to the advertised discrete effort stops. */
  const snapIndex = (value: number, count: number): number =>
    Math.max(0, Math.min(count - 1, Math.round(value)))

  const rollback = useCallback((): void => {
    const previous = committedRef.current
    gesture.current = undefined
    previewRef.current = Math.max(0, effortIndex(levels, previous))
    pointerActiveRef.current = false
    activePointerIdRef.current = null
    draggingRef.current = false
    setPreview(Math.max(0, effortIndex(levels, previous)))
    setDragging(false)
  }, [levels])

  const commit = useCallback(async (raw: number): Promise<void> => {
    if (committingRef.current) return
    const live = directory.store.getSnapshot()
    if (live.status === 'selecting' || !levels.length || targetOf(live) !== targetOf(state)) {
      rollback()
      return
    }
    committingRef.current = true
    const previous = committedRef.current

    // Hand focus to the menu BEFORE the busy state disables the input: a
    // disabled focused input drops focus onto <body>, and the official shell
    // closes the menu on a blur that leaves the card — the snap-shut every
    // commit shipped with (issue #13). Same handoff as the pane switch.
    const menu = inputRef.current?.closest<HTMLElement>('[role="menu"]')
    if (menu !== null && menu !== undefined) {
      if (document.activeElement === inputRef.current) resumeFocus.current = menu
      menu.tabIndex = -1
      menu.focus({ preventScroll: true })
    }

    setDragging(false)
    setCommitting(true)
    setLocalError(null)

    // Optimistic snap from the rendered levels keeps the thumb responsive.
    // The commit runs against the LIVE snapshot's levels on purpose: the old
    // re-load here swung the shared catalog into its loading state on every
    // pick (the open menu visually collapsed on slow third-party catalogs),
    // and the official entry re-runs that load on every menu open anyway, so
    // the levels this slider rendered are already the fresh ones.
    const index = snapIndex(raw, levels.length)
    const next = levels[index]?.id
    if (next === undefined) {
      committingRef.current = false
      setCommitting(false)
      rollback()
      return
    }

    previewRef.current = index
    setPreview(index)

    try {
      const current = state.current
      if (current === null) throw new Error(t('sliderNoCurrent'))
      const outcome = await directory.select({
        provider: current.provider,
        model: current.model,
        reasoningEffort: next,
      })
      // Kernels through 0.1.6-alpha.1 reject by throwing; 0.1.6-alpha.2
      // resolves the refusal result instead. Normalizing it into a throw keeps
      // the optimistic rollback and the in-menu error line identical.
      const refusal = selectRefusalMessage(outcome)
      if (refusal !== undefined) throw new Error(refusal)

      const snapshot = directory.store.getSnapshot()
      const accepted = effortIndex(levels, snapshot.current?.reasoningEffort)
      const settled = accepted >= 0 ? accepted : index
      const settledId = levels[settled]?.id ?? next
      committedRef.current = settledId
      previewRef.current = settled
      setPreview(settled)
    } catch (cause) {
      const restore = Math.max(0, effortIndex(levels, previous))
      committedRef.current = previous
      previewRef.current = restore
      setPreview(restore)
      setLocalError(cause instanceof Error ? cause.message : String(cause))
    } finally {
      committingRef.current = false
      setCommitting(false)
    }
  }, [directory, levels, state, rollback, t])

  const rawFromPointer = (input: HTMLInputElement, clientX: number): number => {
    const track = input.parentElement?.getBoundingClientRect()
    const bounds = track?.width ? track : input.getBoundingClientRect()
    if (bounds.width <= 0 || levels.length < 2) return previewRef.current
    return Math.max(
      0,
      Math.min(levels.length - 1, (clientX - bounds.left) / bounds.width * (levels.length - 1)),
    )
  }

  const showPointerPreview = (raw: number): void => {
    // Move continuously with the pointer. Only the label and the final
    // selection snap to the discrete stops the model actually exposes.
    if (previewRef.current === raw) return
    previewRef.current = raw
    setPreview(raw)
  }

  const beginDragging = (input: HTMLInputElement, pointerId: number, clientX: number): void => {
    if (busy || pointerActiveRef.current) return
    gesture.current = targetOf(state)
    pointerActiveRef.current = true
    activePointerIdRef.current = pointerId
    draggingRef.current = true
    setDragging(true)
    showPointerPreview(rawFromPointer(input, clientX))
    try {
      if (!input.hasPointerCapture?.(pointerId)) input.setPointerCapture?.(pointerId)
    } catch {
      // The window-level pointer listeners below remain the reliable fallback.
    }
  }

  const moveDragging = (input: HTMLInputElement, pointerId: number, clientX: number): void => {
    if (!pointerActiveRef.current || activePointerIdRef.current !== pointerId) return
    showPointerPreview(rawFromPointer(input, clientX))
  }

  const stopDragging = (input: HTMLInputElement, pointerId?: number, clientX?: number): void => {
    if (!pointerActiveRef.current) return
    if (pointerId !== undefined && activePointerIdRef.current !== pointerId) return
    if (gesture.current !== targetOf(directory.store.getSnapshot())) { rollback(); return }
    gesture.current = undefined
    const raw = clientX === undefined ? previewRef.current : rawFromPointer(input, clientX)
    pointerActiveRef.current = false
    activePointerIdRef.current = null
    draggingRef.current = false
    if (pointerId !== undefined && input.hasPointerCapture?.(pointerId)) {
      input.releasePointerCapture?.(pointerId)
    }
    void commit(raw)
  }

  globalPointerMoveRef.current = (event) => {
    const input = inputRef.current
    if (input !== null) moveDragging(input, event.pointerId, event.clientX)
  }
  globalPointerEndRef.current = (event) => {
    const input = inputRef.current
    if (input !== null) stopDragging(input, event.pointerId, event.clientX)
  }
  globalPointerCancelRef.current = (event) => {
    if (activePointerIdRef.current !== event.pointerId) return
    rollback()
  }

  useEffect(() => {
    const move = (event: PointerEvent) => globalPointerMoveRef.current?.(event)
    const end = (event: PointerEvent) => globalPointerEndRef.current?.(event)
    const cancel = (event: PointerEvent) => globalPointerCancelRef.current?.(event)
    window.addEventListener('pointermove', move, true)
    window.addEventListener('pointerup', end, true)
    window.addEventListener('pointercancel', cancel, true)
    return () => {
      window.removeEventListener('pointermove', move, true)
      window.removeEventListener('pointerup', end, true)
      window.removeEventListener('pointercancel', cancel, true)
    }
  }, [])

  const onKeyDown = (event: ReactKeyboardEvent<HTMLInputElement>): void => {
    if (pointerActiveRef.current) return
    const count = levels.length
    const clamp = (value: number, max: number): number => Math.max(0, Math.min(max, Math.round(value)))
    const current = clamp(Number(event.currentTarget.value), count - 1)
    let target: number | undefined
    if (event.key === 'ArrowLeft' || event.key === 'ArrowDown' || event.key === 'PageDown') {
      target = Math.max(0, current - 1)
    } else if (event.key === 'ArrowRight' || event.key === 'ArrowUp' || event.key === 'PageUp') {
      target = Math.min(count - 1, current + 1)
    } else if (event.key === 'Home') {
      target = 0
    } else if (event.key === 'End') {
      target = count - 1
    }
    if (target === undefined) return
    // The official menu roams focus with the same keys: keep them on the
    // slider while it owns the gesture.
    event.stopPropagation()
    event.preventDefault()
    void commit(target)
  }

  // The popover body is replicated from upstream: the slider (or the no-levels
  // hint), a separator, then ONE model row (name · current effort ›) whose
  // click opens the official model list. The official menu's two root cells
  // are hidden by the mount — the slider IS the effort control, so the
  // "Effort" drill-in is gone, and the model row is this replication.
  const current = state.current
  const group = state.groups.find(candidate => candidate.id === current?.provider)
  const model = group?.models.find(candidate => candidate.id === current?.model)
  // Labels follow the upstream row contract: the model text is the display
  // name or the bare model id, and the effort text follows the IN-FLIGHT
  // preview so the row names the level the thumb is on while dragging — once
  // the commit settles the preview rests on the store's value again.
  const modelLabel = model?.name ?? (current === null ? t('triggerFallback') : current.model)
  const effortLabel = levels[Math.max(0, Math.min(levels.length - 1, Math.round(preview)))]?.name
    ?? model?.reasoning?.efforts[0]?.name ?? t('effortDefault')

  const count = levels.length
  const title = error === null
    ? t('sliderEffortTitle', { name: effortLabel })
    : t('sliderEffortTitleError', { error })

  return (
    <div className="bre-slider-body">
      <div className="bre-slider-advanced">
        {available ? (
          <AnimatedTrack progress={preview / (count - 1)} peak={Math.round(preview) === count - 1} dragging={dragging}
            busy={busy} error={error} title={title} model={current?.model} provider={current?.provider} modelName={model?.name}>
            <input ref={inputRef} type="range" className="bre-effort-input" min={0} max={count - 1} step={1}
              value={Math.round(preview)} disabled={busy} aria-label={t('sliderEffortAria')} aria-valuetext={effortLabel}
              onChange={event => {
                if (!pointerActiveRef.current && !committingRef.current) void commit(event.currentTarget.valueAsNumber)
              }}
              onPointerDown={event => {
                if (event.button !== 0 || pointerActiveRef.current || busy) return
                event.preventDefault()
                event.currentTarget.focus()
                beginDragging(event.currentTarget, event.pointerId, event.clientX)
              }}
              onPointerMove={event => moveDragging(event.currentTarget, event.pointerId, event.clientX)}
              onPointerUp={event => stopDragging(event.currentTarget, event.pointerId, event.clientX)}
              onPointerCancel={event => { if (activePointerIdRef.current === event.pointerId) rollback() }}
              onBlur={event => stopDragging(event.currentTarget)} onKeyDown={onKeyDown} />
          </AnimatedTrack>
        ) : <span className="bre-slider-hint">{t('sliderNoLevels')}</span>}
      </div>
      <div className="bre-menu-separator" aria-hidden="true" />
      <button type="button" role="menuitem" className="bre-model-row" disabled={busy} onClick={props.pickModel}>
        <span className="bre-model-row-name" title={modelLabel}>{modelLabel}</span>
        <span className="bre-model-row-effort">{effortLabel}</span>
        <span className="bre-row-chevron" aria-hidden="true">›</span>
      </button>
      {error && <div className="bre-model-error" role={available ? undefined : 'status'} aria-hidden={available || undefined}>{error}</div>}
    </div>
  )
}
