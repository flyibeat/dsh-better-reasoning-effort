// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createRoot } from 'react-dom/client'
import { flushSync } from 'react-dom'
import { PLUGIN_ID } from '../src/constants.js'
import { zh } from '../src/client/locales.js'
import { SliderToggle } from '../src/client/SliderToggle.js'
import { BundleSliderSettings, registerBundleSettings } from '../src/client/injection/slider-toggle-slot.js'
import { runnerIds, runnerStore, RUNNER_STORAGE_KEY } from '../src/client/animation/runners.js'
import { sliderEnabled, syncSliderEnabled } from '../src/client/slider-pref.js'
import type { ClientContext, SlotRegistrarFace } from '../src/client/types.js'

function translate(key: string, params?: Record<string, string | number>) {
  return (zh[key as keyof typeof zh] ?? key).replace('{name}', String(params?.name ?? ''))
}

let host: HTMLDivElement
let root: ReturnType<typeof createRoot>
beforeEach(() => {
  host = document.createElement('div')
  document.body.appendChild(host)
  root = createRoot(host)
  syncSliderEnabled(true)
})
afterEach(() => {
  root.unmount()
  host.remove()
  runnerStore.set('auto', false)
  runnerStore.setDeepSeekDefault('deepseek', false)
  runnerStore.setSize(100, false)
  syncSliderEnabled(true)
  localStorage.clear()
  vi.restoreAllMocks()
})

function renderBoth() {
  flushSync(() => root.render(<>
    <section id="detail"><BundleSliderSettings view="page" t={translate} /></section>
    <section id="models"><SliderToggle t={translate} /></section>
  </>))
}
function pick(id: string) {
  const radio = host.querySelector<HTMLInputElement>(`#detail input[type=radio][value="${id}"]`)!
  flushSync(() => radio.click())
  expect(radio.checked).toBe(true)
}

describe('plugin Settings gallery', () => {
  it('registers only our package, and releases the slot on unload', () => {
    const release = vi.fn()
    const register = vi.fn(() => release)
    const slots: SlotRegistrarFace = { inject: (_, bind) => bind(), register }
    const dispose = registerBundleSettings({ slots } as unknown as ClientContext)
    expect(register).toHaveBeenCalledWith({ name: 'plugins.bundle.config', key: PLUGIN_ID, locale: PLUGIN_ID }, BundleSliderSettings)
    dispose()
    expect(release).toHaveBeenCalledOnce()
    expect(() => registerBundleSettings({} as ClientContext)()).not.toThrow()
  })
  it('does not put the gallery in summaries or the original Models footer', () => {
    flushSync(() => root.render(<><BundleSliderSettings view="summary" t={translate} /><SliderToggle t={translate} /></>))
    expect(host.querySelector('.bre-gallery')).toBeNull()
    expect(host.querySelectorAll('[role=switch]')).toHaveLength(1)
  })
  it('provides ten named portraits, two modes and one interactive preview, not ten canvases', () => {
    renderBoth()
    const detail = host.querySelector('#detail')!
    const radios = [...detail.querySelectorAll<HTMLInputElement>('input[type=radio]')]
    expect(radios.map(r => r.value)).toEqual(['auto', 'off', ...runnerIds])
    expect(new Set(radios.map(r => r.name)).size).toBe(1)
    expect(radios.filter(r => r.checked).map(r => r.value)).toEqual(['auto'])
    expect(detail.querySelectorAll('.bre-gallery-portrait')).toHaveLength(10)
    expect(detail.querySelectorAll('.bre-gallery canvas')).toHaveLength(0)
    expect(detail.querySelectorAll('.bre-effort-input')).toHaveLength(1)
    for (const r of radios) {
      expect(r.labels?.[0]?.textContent).toContain(translate(`settings.runner.${r.value}`))
    }
  })
  it('pins every runner immediately and keeps the other settings page in sync', () => {
    renderBoth()
    const select = host.querySelector<HTMLSelectElement>('#models select')!
    for (const id of runnerIds) {
      pick(id)
      expect(localStorage.getItem(RUNNER_STORAGE_KEY)).toBe(id)
      expect(select.value).toBe(id)
      expect(host.querySelectorAll(`.bre-effort[data-bre-runner="${id}"]`)).toHaveLength(2)
      expect(host.querySelector('#detail .bre-gallery-preview')!.textContent).toContain(translate(`settings.runner.${id}`))
    }
    select.value = 'off'
    flushSync(() => { select.dispatchEvent(new Event('change', { bubbles: true })) })
    expect(host.querySelector<HTMLInputElement>('#detail input[value=off]')!.checked).toBe(true)
    expect(host.querySelector('.bre-effort.is-chibi')).toBeNull()
    pick('auto')
    expect(select.value).toBe('auto')
    flushSync(() => runnerStore.setDeepSeekDefault('deepseek-winter'))
    expect(host.querySelectorAll('.bre-effort-snow-canvas')).toHaveLength(2)
    expect(host.querySelector('#detail .bre-gallery-preview')!.textContent).toContain('DeepSeek 示例：大肥鱼·冬装')
  })
  it('does not switch on the actual slider when previewing while disabled', () => {
    syncSliderEnabled(false)
    renderBoth()
    expect(host.querySelector('#detail')?.textContent).toContain(zh.galleryDisabled)
    pick('gemini')
    expect(sliderEnabled()).toBe(false)
    expect(host.querySelector('#models .bre-effort')).toBeNull()
    flushSync(() => syncSliderEnabled(true))
    expect(host.querySelector('#models [data-bre-runner=gemini]')).not.toBeNull()
  })
})
