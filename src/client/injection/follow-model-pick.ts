/**
 * DSH closes the model list after a successful native pick. Return directly to
 * the slider in that same seat, without sending a second model selection.
 * No text matching, event interception, or reopening after an outside action.
 */
import { sliderLevels } from '../ComposerSlider.js'
import type { ModelDirectoryLike } from '../types.js'

export function followModelPick(menu: HTMLElement, directory: ModelDirectoryLike, stillCurrent: () => boolean,
  openSlider: (trigger: HTMLButtonElement) => void) {
  const triggers = document.querySelectorAll<HTMLButtonElement>('[data-composer-card] button[aria-haspopup="menu"][aria-controls]')
  const trigger = Array.from(triggers).find(node => node.getAttribute('aria-controls') === menu.id)
  if (!trigger || !menu.hasAttribute('data-model-menu')) return () => {}
  let expected: { provider: string; model: string } | undefined
  let timer: number | undefined
  let unsubscribe: (() => void) | undefined
  let closed = false
  const stopWaiting = () => {
    expected = undefined
    unsubscribe?.()
    unsubscribe = undefined
    window.clearTimeout(timer)
    document.removeEventListener('pointerdown', stopWaiting, true)
    document.removeEventListener('keydown', stopWaiting, true)
    window.removeEventListener('blur', stopWaiting)
  }
  const arm = (row: Element | null) => {
    stopWaiting()
    if (menu.getAttribute('role') !== 'group' || !row || row.matches('[disabled], [aria-checked="true"]')) return
    const label = row.querySelector<HTMLElement>('[data-provider-id][data-model-id]')
    const provider = label?.dataset.providerId
    const model = label?.dataset.modelId
    if (!provider || !model) return
    expected = { provider, model }
    document.addEventListener('pointerdown', stopWaiting, true)
    document.addEventListener('keydown', stopWaiting, true)
    window.addEventListener('blur', stopWaiting)
  }
  const click = (event: MouseEvent) => {
    if (event.target instanceof Element) arm(event.target.closest('button[role="menuitemradio"]'))
  }
  const key = (event: KeyboardEvent) => {
    if (event.isComposing || event.shiftKey || (event.key !== 'Enter' && event.key !== 'Tab')) return
    if (!(event.target instanceof HTMLInputElement) || event.target.getAttribute('role') !== 'searchbox') return
    const id = event.target.getAttribute('aria-activedescendant')
    const row = id && document.getElementById(id)
    if (row && menu.contains(row)) arm(row)
  }
  menu.addEventListener('click', click, true)
  menu.addEventListener('keydown', key, true)
  const check = () => {
    if (!expected) return
    if (!trigger.isConnected || trigger.disabled || document.activeElement !== trigger
      || trigger.getAttribute('aria-expanded') !== 'false' || !trigger.hasAttribute('data-selection-focus')
      || !stillCurrent()) return stopWaiting()
    const state = directory.store.getSnapshot()
    if (state.status === 'error' || state.error) return stopWaiting()
    if (state.pending || state.current?.model !== expected.model || state.current.provider !== expected.provider) return
    stopWaiting()
    if (sliderLevels(state).length >= 2) openSlider(trigger)
  }
  // The host may commit the selection projection just after closing the list.
  // Remain armed for at most one second, cancelled by *any* intervening input.
  return (afterClose = false) => {
    menu.removeEventListener('click', click, true)
    menu.removeEventListener('keydown', key, true)
    if (!afterClose || closed || menu.isConnected || !expected) return stopWaiting()
    closed = true
    unsubscribe = directory.store.subscribe(() => { queueMicrotask(check) })
    timer = window.setTimeout(stopWaiting, 1000)
    queueMicrotask(check)
  }
}
