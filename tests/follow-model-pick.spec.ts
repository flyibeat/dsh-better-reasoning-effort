// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createComposerMenu } from '../src/client/injection/composer-menu.js'
import { directoryFixture } from './support/composer-fixture.js'

const teardown: Array<() => void> = []
afterEach(() => {
  for (const dispose of teardown.splice(0)) dispose()
  document.body.replaceChildren()
})

/** The host owns the portal, search, focus restoration and model submission. */
function seat() {
  document.body.innerHTML = `
    <div data-composer-card><button aria-haspopup="menu" aria-expanded="true" aria-controls="models">Model</button></div>
    <div role="group" data-model-menu id="models">
      <input role="searchbox" aria-activedescendant="qwen-option" />
      <button role="menuitemradio" id="qwen-option" aria-checked="false">
        <span data-provider-id="aliyun" data-model-id="qwen-max">Qwen</span>
      </button>
    </div>`
  const trigger = document.querySelector<HTMLButtonElement>('[aria-haspopup]')!
  const list = document.getElementById('models')!
  const directory = directoryFixture()
  const desired = directory.store.getSnapshot()
  directory.update({ ...desired, current: { provider: 'else', model: 'other' } })
  let enabled = true
  const plugin = createComposerMenu({
    menuOf: () => document.getElementById('models') ?? undefined,
    directory: () => directory, sliderEnabled: () => enabled, refreshed: render => render(),
    t: (key: string) => key,
  })
  teardown.push(plugin.dispose)
  const back = vi.fn(() => {
    trigger.setAttribute('aria-expanded', 'true')
    trigger.setAttribute('aria-controls', 'models')
    document.body.insertAdjacentHTML('beforeend', `<div data-model-menu role="menu" id="models">
      <button role="menuitem">Model</button><button role="menuitem">Effort</button></div>`)
    plugin.reconcile()
  })
  trigger.addEventListener('click', back)
  plugin.reconcile()
  const choose = (keyboard = false) => {
    if (keyboard) {
      list.querySelector('[role=searchbox]')!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }))
    } else list.querySelector<HTMLButtonElement>('#qwen-option')!.click()
  }
  const close = () => {
    trigger.setAttribute('aria-expanded', 'false')
    trigger.setAttribute('data-selection-focus', '')
    trigger.removeAttribute('aria-controls')
    trigger.focus()
    list.remove()
    plugin.reconcile()
  }
  return { directory, desired, choose, close, back, disable: () => { enabled = false }, dispose: plugin.dispose }
}

describe('return to the same slider after a native model switch', () => {
  it.each([true, false])('returns after a confirmed selection (keyboard: %s) without selecting twice', async keyboard => {
    const s = seat()
    s.choose(keyboard)
    s.directory.update(s.desired)
    s.close()
    await Promise.resolve()
    expect(s.back).toHaveBeenCalledOnce()
    expect(s.directory.select).not.toHaveBeenCalled()
    expect(document.activeElement).toBe(document.querySelector('.bre-effort-input'))
    expect(document.querySelector('.bre-model-row-name')?.textContent).toBe('Qwen Max')
    expect(document.querySelector('.bre-effort')?.getAttribute('data-bre-runner')).toBe('qwen')
  })
  it('waits for the selected model projection before reopening', async () => {
    const s = seat()
    s.choose(); s.close()
    await Promise.resolve()
    expect(s.back).not.toHaveBeenCalled()
    s.directory.update(s.desired)
    await Promise.resolve()
    expect(s.back).toHaveBeenCalledOnce()
  })
  it.each(['outside', 'escape', 'rejected', 'disabled', 'dispose', 'unavailable', 'none'])('does not take focus on %s', async reason => {
    const s = seat()
    if (reason !== 'none') s.choose()
    if (reason === 'outside') document.body.dispatchEvent(new Event('pointerdown', { bubbles: true }))
    if (reason === 'escape') document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
    if (reason === 'disabled') s.disable()
    if (reason === 'rejected') s.directory.update({ ...s.desired, status: 'error', error: 'refused' })
    else if (reason === 'unavailable') s.directory.update({ ...s.desired, groups: [] })
    else s.directory.update(s.desired)
    s.close()
    if (reason === 'dispose') s.dispose()
    await Promise.resolve()
    expect(s.back).not.toHaveBeenCalled()
  })
})
