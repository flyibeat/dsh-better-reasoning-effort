// @vitest-environment jsdom
import { readFileSync } from 'node:fs'
import * as radiation from '../src/client/animation/radiation.js'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createRoot } from 'react-dom/client'
import { flushSync } from 'react-dom'
import { SliderToggle } from '../src/client/SliderToggle.js'
import { AnimatedTrack } from '../src/client/animation/AnimatedTrack.js'
import { animateTrack } from '../src/client/animation/animate.js'
import { ANIMATION_STYLES } from '../src/client/animation/styles.js'
import { en, zh } from '../src/client/locales.js'
import {
  detectModelRunner, parseRunnerPreference, parseRunnerSize, runnerIds, runnerSprites,
  runnerStore, RUNNER_SIZE_STORAGE_KEY, RUNNER_STORAGE_KEY, sliderAppearance, syncRunnerSetting,
} from '../src/client/animation/runners.js'

afterEach(() => {
  runnerStore.set('auto', false)
  runnerStore.setDeepSeekDefault('deepseek', false)
  runnerStore.setSize(100, false)
  window.localStorage.clear()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

describe('runner art and model detection', () => {
  it('ships ten horizontal 16-frame strips and a light/dark palette per family', () => {
    expect(runnerIds).toHaveLength(10)
    const families = new Set<string>()
    for (const id of runnerIds) {
      const art = runnerSprites[id]
      const bytes = readFileSync(`assets/runners/${id}.png`)
      expect(bytes.readUInt32BE(0)).toBe(0x89504e47)
      expect(art.frames).toBe(16)
      expect(bytes.readUInt32BE(16) / art.frames).toBe(80)
      expect(bytes.readUInt32BE(20)).toBe(110)
      expect(ANIMATION_STYLES).toContain(`.bre-effort[data-bre-theme="${art.family}"]`)
      expect(zh[`settings.runner.${id}`]).toBeTruthy()
      expect(en[`settings.runner.${id}`]).toBeTruthy()
      families.add(art.family)
    }
    expect(families.size).toBe(9)
    expect(ANIMATION_STYLES).not.toContain('.re-effort')
    expect(ANIMATION_STYLES).toContain('prefers-reduced-motion: reduce')
  })
  it.each([
    ['deepseek-v4', 'deepseek'], ['bridge/gpt-6', 'openai'], ['claude-sonnet', 'claude'],
    ['gemini-pro', 'gemini'], ['grok-3', 'grok'], ['kimi-k3', 'kimi'],
    ['glm-5', 'glm'], ['alias/qwen3', 'qwen'], ['minimax-m2', 'minimax'],
  ])('uses the model before the provider for %s', (model, family) => {
    expect(detectModelRunner(model, undefined, 'openai')).toBe(family)
  })
  it('respects the selected default, a pinned runner, plain mode and malformed settings', () => {
    expect(detectModelRunner('custom', undefined, 'proxy', 'deepseek-winter')).toBe('deepseek-winter')
    expect(detectModelRunner('custom', 'GLM 5')).toBe('glm')
    expect(detectModelRunner('custom', undefined, 'google-gemini')).toBe('gemini')
    expect(sliderAppearance('kimi', 'glm')).toEqual({ runner: 'kimi', family: 'kimi' })
    expect(sliderAppearance('off', 'glm').runner).toBeUndefined()
    expect(parseRunnerPreference('__proto__')).toBe('auto')
    expect(['-20', '74', 'oops', '450'].map(parseRunnerSize)).toEqual([50, 75, 100, 125])
  })
  it('keeps local choices when storage is disabled and never echoes sync events', () => {
    const save = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw Error('blocked') })
    runnerStore.set('qwen')
    expect(runnerStore.getSnapshot()).toBe('qwen')
    syncRunnerSetting({ key: RUNNER_STORAGE_KEY, newValue: 'kimi' })
    syncRunnerSetting({ key: RUNNER_SIZE_STORAGE_KEY, newValue: '65' })
    expect([runnerStore.getSnapshot(), runnerStore.getSize()]).toEqual(['kimi', 65])
    expect(save).toHaveBeenCalledOnce()
  })
})

describe('animated track lifecycle', () => {
  it('previews character, size and plain mode locally, without a model directory', () => {
    const element = document.createElement('div')
    const root = createRoot(element)
    try {
      flushSync(() => root.render(<SliderToggle t={key => zh[key as keyof typeof zh]} />))
      const mode = element.querySelector('select')!
      const get = () => element.querySelector<HTMLElement>('.bre-effort')!
      expect(get().dataset.breRunner).toBe('deepseek')
      mode.value = 'deepseek-winter'
      flushSync(() => { mode.dispatchEvent(new Event('change', { bubbles: true })) })
      expect(get().dataset.breRunner).toBe('deepseek-winter')
      expect(get().querySelector('canvas.bre-effort-snow-canvas')).not.toBeNull()
      expect(window.localStorage.getItem(RUNNER_STORAGE_KEY)).toBe('deepseek-winter')
      flushSync(() => runnerStore.setSize(125))
      expect(get().style.getPropertyValue('--bre-runner-scale')).toBe('2.5')
      flushSync(() => runnerStore.set('off'))
      expect(get().dataset.breRunner).toBeUndefined()
      expect(get().querySelectorAll('canvas')).toHaveLength(1)
      expect(get().querySelector('input[type=range]')).not.toBeNull()
    } finally { root.unmount() }
  })
  it('keeps the current frame when starting or ending a drag', () => {
    const element = document.createElement('div')
    const root = createRoot(element)
    const rate = vi.fn()
    Object.defineProperty(HTMLElement.prototype, 'getAnimations', { configurable: true, value: () => [
      { animationName: 'bre-runner-cycle', updatePlaybackRate: rate },
    ] })
    try {
      const render = (dragging: boolean) => flushSync(() => root.render(
        <AnimatedTrack dragging={dragging} peak={false} progress={0.5} model="gpt-6"><input /></AnimatedTrack>,
      ))
      render(false); render(true); render(false)
      expect(rate.mock.calls.map(call => call[0])).toEqual([1, 720 / 420, 1])
      expect(element.querySelector('[data-bre-runner="openai"] .bre-effort-speed-canvas')).not.toBeNull()
    } finally {
      root.unmount()
      Reflect.deleteProperty(HTMLElement.prototype, 'getAnimations')
    }
  })
  it('stops drawing in reduced motion and releases the pending frame at disposal', () => {
    const media = Object.assign(new EventTarget(), { matches: false })
    vi.stubGlobal('matchMedia', () => media)
    vi.spyOn(document, 'hidden', 'get').mockReturnValue(false)
    const raf = vi.fn(() => 42)
    const cancel = vi.fn()
    vi.stubGlobal('requestAnimationFrame', raf)
    vi.stubGlobal('cancelAnimationFrame', cancel)
    const canvas = document.createElement('canvas')
    const clearRect = vi.fn()
    const context = { clearRect, setTransform: vi.fn() } as unknown as CanvasRenderingContext2D
    vi.spyOn(canvas, 'getContext').mockReturnValue(context)
    vi.spyOn(canvas, 'getBoundingClientRect').mockReturnValue({ width: 210, height: 30 } as DOMRect)
    const draw = vi.spyOn(radiation, 'drawRadiation').mockImplementation(() => {})
    const state = { current: { progress: 0.6, family: 'deepseek', runner: 'deepseek', scale: 1, dragging: false } } as const
    const binding = animateTrack(canvas, null, state)!
    expect(raf).toHaveBeenCalledOnce()
    media.matches = true
    media.dispatchEvent(new Event('change'))
    expect(cancel).toHaveBeenCalledWith(42)
    expect(raf).toHaveBeenCalledOnce()
    expect(draw).toHaveBeenCalledTimes(2)
    binding.redraw()
    expect(draw).toHaveBeenCalledTimes(3)
    media.matches = false
    media.dispatchEvent(new Event('change'))
    expect(raf).toHaveBeenCalledTimes(2)
    binding.dispose()
    media.dispatchEvent(new Event('change'))
    expect(cancel).toHaveBeenCalledTimes(2)
    expect(draw).toHaveBeenCalledTimes(4)
  })
})
