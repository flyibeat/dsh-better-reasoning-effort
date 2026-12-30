import { memo, useId, type CSSProperties } from 'react'
import type { SliderToggleProps } from '../SliderToggle.js'
import {
  runnerIds, runnerSprites, runnerStore, RUNNER_LOOP_MS, type RunnerId, type RunnerPreference,
} from './runners.js'

interface GalleryProps extends SliderToggleProps {
  mode: RunnerPreference
}

/** Use the bundled strips directly. A gallery needs no separate animation clocks, canvases, or requests. */
function Portrait({ id, index }: { id: RunnerId; index: number }) {
  const sprite = runnerSprites[id]
  return <span aria-hidden="true" className="bre-gallery-portrait" style={{
    backgroundImage: `url("${sprite.image}")`,
    '--bre-runner-frames': sprite.frames,
    animationDelay: `${-index * 3 * RUNNER_LOOP_MS / sprite.frames}ms`,
  } as CSSProperties} />
}

/** Native radios provide a single tab stop and keyboard navigation across all twelve choices. */
export const RunnerGallery = memo(function RunnerGallery({ t, mode }: GalleryProps) {
  const group = useId()
  const modes = ['auto', 'off'] as const
  const choice = (id: RunnerPreference, index: number) => {
    const sprite = id === 'auto' || id === 'off' ? undefined : id
    const label = t(`settings.runner.${id}`)
    return (
      <label className="bre-gallery-choice" key={id}>
        <input type="radio" name={group} value={id} checked={mode === id}
          onChange={() => runnerStore.set(id)} />
        <span className="bre-gallery-card" data-bre-theme={sprite && runnerSprites[sprite].family}>
          {sprite && <Portrait id={sprite} index={index} />}
          <span className="bre-gallery-name">{label}</span>
        </span>
      </label>
    )
  }
  return (
    <fieldset className="bre-gallery">
      <legend>{t('runnerLabel')}</legend>
      <div className="bre-gallery-modes">{modes.map(choice)}</div>
      <div className="bre-gallery-grid">{runnerIds.map(choice)}</div>
    </fieldset>
  )
})
