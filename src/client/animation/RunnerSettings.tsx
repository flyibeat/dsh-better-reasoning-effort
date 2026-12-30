import { useState, useSyncExternalStore } from 'react'
import type { SliderToggleProps } from '../SliderToggle.js'
import { AnimatedTrack } from './AnimatedTrack.js'
import {
  parseDeepSeekDefaultRunner, parseRunnerPreference, runnerIds, runnerStore, RUNNER_SIZE,
} from './runners.js'

/** A local preview, deliberately without any directory or selection callbacks. */
export function RunnerSettings({ t }: SliderToggleProps) {
  const mode = useSyncExternalStore(runnerStore.subscribe, runnerStore.getSnapshot)
  const size = useSyncExternalStore(runnerStore.subscribe, runnerStore.getSize)
  const variant = useSyncExternalStore(runnerStore.subscribe, runnerStore.getDeepSeekDefault)
  const [value, setValue] = useState(65)
  const [dragging, setDragging] = useState(false)
  const options = ['auto', ...runnerIds, 'off']
  return (
    <div className="bre-runner-settings">
      <div className="bre-runner-fields">
        <label>
          <span>{t('runnerLabel')}</span>
          <select value={mode} onChange={event => runnerStore.set(parseRunnerPreference(event.currentTarget.value))}>
            {options.map(id => <option key={id} value={id}>{t(`settings.runner.${id}`)}</option>)}
          </select>
        </label>
        {mode === 'auto' && (
          <label>
            <span>{t('runnerVariant')}</span>
            <select value={variant} onChange={event => runnerStore.setDeepSeekDefault(parseDeepSeekDefaultRunner(event.currentTarget.value))}>
              {['deepseek', 'deepseek-winter'].map(id => <option key={id} value={id}>{t(`settings.runner.${id}`)}</option>)}
            </select>
          </label>
        )}
        {mode !== 'off' && (
          <label>
            <span>{t('runnerSize')} · {size}%</span>
            <input type="range" min={RUNNER_SIZE.min} max={RUNNER_SIZE.max} step={RUNNER_SIZE.step}
              aria-label={t('runnerSize')} aria-valuetext={`${size}%`} value={size}
              onChange={event => runnerStore.setSize(event.currentTarget.valueAsNumber)} />
          </label>
        )}
      </div>
      <div className="bre-runner-demo">
        <AnimatedTrack model="deepseek" progress={value / 100} peak={value === 100} dragging={dragging}>
          <input type="range" className="bre-effort-input" min={0} max={100} value={value}
            aria-label={t('runnerPreview')} aria-valuetext={`${value}%`}
            onChange={event => setValue(event.currentTarget.valueAsNumber)}
            onPointerDown={event => { event.currentTarget.setPointerCapture?.(event.pointerId); setDragging(true) }}
            onPointerUp={() => setDragging(false)} onLostPointerCapture={() => setDragging(false)}
            onPointerCancel={() => setDragging(false)} onBlur={() => setDragging(false)} />
        </AnimatedTrack>
        <div className="bre-slider-setting-description">{t('runnerPreviewHint')}</div>
        <div className="bre-runner-motion-note">{t('runnerMotion')}</div>
      </div>
    </div>
  )
}
