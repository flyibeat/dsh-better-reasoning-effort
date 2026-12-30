// Adapted from HanaAyane/dsh-reasoning-effort v1.0.2 (MIT). See LICENSE-HanaAyane.
import { RUNNER_DRAG_LOOP_MS, RUNNER_LOOP_MS } from './runners.js'
import { trackThemeCSS } from './track-themes.js'

export const ANIMATION_STYLES = `
${trackThemeCSS}
.bre-effort {
  display: flex;
  flex-direction: column;
  align-items: stretch;
  width: 100%;
  min-width: 0;
  color: var(--dsw-alias-label-secondary);
  user-select: none;
  box-sizing: border-box;
}
.bre-effort-slider {
  --bre-progress: 50%;
  position: relative;
  width: 100%;
  height: 30px;
  flex: 0 0 30px;
  border-radius: 999px;
  isolation: isolate;
  transition: filter 180ms ease;
}
.bre-effort-track {
  position: absolute;
  inset: 0;
  overflow: hidden;
  border-radius: inherit;
  background: var(--bre-track-dark);
  box-shadow:
    inset 0 1px 0 color-mix(in srgb, var(--bre-track-accent) 24%, transparent),
    inset 0 -1px 0 rgba(0, 0, 0, .52),
    0 3px 10px rgba(8, 25, 55, .38);
}
.bre-effort-track::before {
  position: absolute;
  inset: 0 auto 0 0;
  width: var(--bre-progress);
  border-radius: inherit;
  transition: width 190ms cubic-bezier(.22,1,.36,1);
}
.bre-effort-track::after {
  content: "";
  position: absolute;
  inset: 0;
  background:
    radial-gradient(circle at 18% 45%, color-mix(in srgb, var(--bre-track-accent) 18%, transparent), transparent 28%),
    linear-gradient(90deg, rgba(0, 0, 0, .08), transparent 38%, color-mix(in srgb, var(--bre-track-accent) 18%, transparent));
  pointer-events: none;
}
.bre-effort[data-bre-theme="gemini"] .bre-effort-track::after {
  background:
    radial-gradient(circle at 18% 45%, rgba(251, 191, 36, .18), transparent 26%),
    radial-gradient(circle at 44% 55%, rgba(16, 185, 129, .16), transparent 28%),
    linear-gradient(90deg, rgba(255, 255, 255, .05), transparent 34%, rgba(66, 133, 244, .2) 65%, rgba(244, 63, 94, .18) 100%);
}
.bre-effort-fx {
  position: absolute;
  z-index: 1;
  inset: 0;
  overflow: hidden;
  border-radius: inherit;
  pointer-events: none;
}
.bre-effort-canvas {
  position: absolute;
  z-index: 2;
  inset: 0;
  width: 100%;
  height: 100%;
  opacity: 1;
  image-rendering: pixelated;
  mix-blend-mode: screen;
  transition: filter 140ms ease;
}
.bre-effort-speed-canvas {
  position: absolute;
  z-index: 3;
  inset: 0;
  width: 100%;
  height: 100%;
  mix-blend-mode: normal;
  pointer-events: none;
  transition: filter 140ms ease;
}
.bre-effort.is-dragging .bre-effort-speed-canvas {
  filter: saturate(1.35) brightness(1.18);
}
.bre-effort[data-bre-runner="deepseek-winter"] .bre-effort-flare {
  opacity: .42;
}
.bre-effort-snow-canvas {
  position: absolute;
  z-index: 3;
  inset: -14px -6px;
  width: calc(100% + 12px);
  height: calc(100% + 28px);
  mix-blend-mode: normal;
  pointer-events: none;
}
.bre-effort[data-bre-runner="deepseek-winter"] .bre-effort-track {
  box-shadow:
    inset 0 1px 0 rgba(224, 246, 255, .52),
    inset 0 -1px 0 rgba(0, 0, 0, .45),
    0 3px 12px rgba(56, 152, 236, .34);
}
body:not([data-ds-dark-theme]) .bre-effort[data-bre-runner="deepseek-winter"] .bre-effort-track {
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, .98),
    inset 0 0 0 1px rgba(14, 132, 214, .34),
    0 3px 12px rgba(14, 132, 214, .22);
}
.bre-effort-flare {
  position: absolute;
  z-index: 3;
  top: 50%;
  left: var(--bre-progress);
  width: 78px;
  height: 46px;
  border-radius: 50%;
  background: radial-gradient(ellipse at 100% 50%, rgba(255,255,255,.96) 0 4%,
    color-mix(in srgb, var(--bre-track-accent), white) 11%,
    color-mix(in srgb, var(--bre-track-accent) 50%, transparent) 28%,
    color-mix(in srgb, var(--bre-track-accent) 20%, transparent) 49%, transparent 74%);
  filter: blur(2px) saturate(1.25);
  mix-blend-mode: screen;
  transform: translate(-100%, -50%);
  transition: left 70ms linear, filter 140ms ease;
  pointer-events: none;
}
.bre-effort-flare::before,
.bre-effort-flare::after {
  content: "";
  position: absolute;
  inset: 50% auto auto 100%;
  border-radius: 999px;
  transform: translate(-50%, -50%);
}
.bre-effort-flare::before {
  width: 52px;
  height: 1px;
  background: linear-gradient(90deg, transparent, color-mix(in srgb, var(--bre-track-accent) 42%, transparent),
    #fff, color-mix(in srgb, var(--bre-track-accent) 65%, transparent), transparent);
  box-shadow: 0 0 7px var(--bre-track-accent);
}
.bre-effort-flare::after {
  width: 1px;
  height: 20px;
  background: linear-gradient(180deg, transparent, color-mix(in srgb, var(--bre-track-accent), white), transparent);
  box-shadow: 0 0 7px var(--bre-track-accent);
}
.bre-effort-knob {
  position: absolute;
  z-index: 4;
  top: 50%;
  left: clamp(14px, var(--bre-progress), calc(100% - 14px));
  width: 28px;
  height: 28px;
  border: 1px solid rgba(255,255,255,.94);
  border-radius: 50%;
  background: #fff;
  box-shadow:
    0 0 0 2px color-mix(in srgb, var(--bre-track-accent) 18%, transparent),
    0 0 14px color-mix(in srgb, var(--bre-track-accent) 52%, transparent),
    0 2px 7px rgba(0,0,0,.3);
  transform: translate(-50%, -50%);
  transition: left 190ms cubic-bezier(.22,1,.36,1), transform 160ms ease, box-shadow 180ms ease, filter 140ms ease;
  pointer-events: none;
}
.bre-effort.is-chibi {
  --bre-runner-width: calc(40px * var(--bre-runner-scale, 1));
  --bre-runner-height: calc(55px * var(--bre-runner-scale, 1));
  --bre-runner-overhang: calc((var(--bre-runner-height) - 55px) / 2);
  padding-block: max(0px, calc(13px + var(--bre-runner-overhang)));
  padding-inline: max(0px, calc((var(--bre-runner-width) - 40px) / 2));
}
.bre-effort.is-chibi .bre-effort-knob {
  left: clamp(10px, var(--bre-progress), calc(100% - 10px));
  width: var(--bre-runner-width);
  height: var(--bre-runner-height);
  border: 0;
  border-radius: 8px;
  background-color: transparent;
  background-repeat: no-repeat;
  background-position: 0 0;
  background-size: calc(var(--bre-runner-frames) * 100%) 100%;
  box-shadow: none !important;
  filter:
    drop-shadow(0 1px 1px rgba(0, 0, 0, .28))
    drop-shadow(0 0 5px color-mix(in srgb, var(--bre-track-accent) 44%, transparent));
  animation: bre-runner-cycle ${RUNNER_LOOP_MS}ms steps(var(--bre-runner-frames), jump-none) infinite;
  transform-origin: 50% 68%;
}
.bre-effort.is-chibi.is-dragging .bre-effort-knob {
  transition: filter 140ms ease;
  filter:
    drop-shadow(0 2px 1px rgba(0, 0, 0, .3))
    drop-shadow(0 0 8px color-mix(in srgb, var(--bre-track-accent) 72%, transparent));
}
.bre-effort-input {
  position: absolute;
  z-index: 5;
  inset: -5px 0;
  width: 100%;
  height: calc(100% + 10px);
  margin: 0;
  opacity: 0;
  cursor: grab;
  touch-action: none;
}
.bre-effort.is-chibi .bre-effort-input {
  /* Include both overhanging edges of the sprite in the hit area. */
  --bre-edge: max(0px, calc(var(--bre-runner-width) / 2 - 10px));
  left: calc(-1 * var(--bre-edge));
  width: calc(100% + 2 * var(--bre-edge));
  --bre-runner-hit-inset: max(5px, calc(var(--bre-runner-height) / 2 - 15px));
  top: calc(-1 * var(--bre-runner-hit-inset));
  height: calc(100% + 2 * var(--bre-runner-hit-inset));
}
.bre-effort-input:active { cursor: grabbing; }
.bre-effort-input:focus-visible + .bre-effort-knob {
  outline: 2px solid var(--dsw-alias-state-business-primary, #4d70ff);
  outline-offset: 2px;
}
.bre-effort.is-dragging .bre-effort-canvas {
  filter: saturate(1.45) brightness(1.28) contrast(1.06);
}
.bre-effort.is-dragging .bre-effort-flare {
  filter: blur(1.5px) saturate(1.6) brightness(1.42);
  transition: filter 140ms ease;
}
.bre-effort.is-dragging .bre-effort-knob {
  transform: translate(-50%, -50%) scale(1.07);
  transition: none;
  box-shadow:
    0 0 0 3px color-mix(in srgb, var(--bre-track-accent) 26%, transparent),
    0 0 20px color-mix(in srgb, var(--bre-track-accent) 82%, transparent),
    0 3px 8px rgba(0,0,0,.32);
}
.bre-effort-slider[data-top] .bre-effort-track {
  animation: bre-effort-dark-breathe 1.9s ease-in-out infinite;
}
.bre-effort-slider[data-top] .bre-effort-knob {
  box-shadow:
    0 0 0 3px color-mix(in srgb, var(--bre-track-accent) 20%, transparent),
    0 0 22px color-mix(in srgb, var(--bre-track-accent) 72%, transparent),
    0 3px 8px rgba(0,0,0,.3);
}
.bre-effort.is-error .bre-effort-slider {
  outline: 1px solid var(--dsw-alias-state-error-secondary);
  outline-offset: 2px;
}
.bre-effort-sr {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}
body:not([data-ds-dark-theme]) .bre-effort-slider {
  filter: none;
}
body:not([data-ds-dark-theme]) .bre-effort-track {
  background: var(--bre-track-light);
  box-shadow:
    inset 0 1px 0 rgba(255,255,255,.9),
    inset 0 0 0 1px color-mix(in srgb, var(--bre-track-accent) 16%, transparent),
    0 3px 10px color-mix(in srgb, var(--bre-track-accent) 13%, transparent);
}
body:not([data-ds-dark-theme]) .bre-effort-track::before {
  content: "";
  z-index: 0;
  background: var(--bre-track-fill);
}
body:not([data-ds-dark-theme]) .bre-effort-slider[data-top] .bre-effort-track::before {
  background: var(--bre-track-peak);
}
.bre-effort.is-dragging .bre-effort-track::before {
  transition: none;
}
body:not([data-ds-dark-theme]) .bre-effort-track::after {
  z-index: 1;
  background: linear-gradient(90deg, rgba(255,255,255,.48), transparent 34%,
    color-mix(in srgb, var(--bre-track-accent) 9%, transparent));
}
body:not([data-ds-dark-theme]) .bre-effort[data-bre-theme="gemini"] .bre-effort-track::after {
  background: linear-gradient(90deg, rgba(255, 255, 255, .5), transparent 34%, rgba(130, 71, 229, .08));
}
body:not([data-ds-dark-theme]) .bre-effort-canvas {
  opacity: .84;
  mix-blend-mode: multiply;
}
body:not([data-ds-dark-theme]) .bre-effort-flare {
  background: radial-gradient(ellipse at 100% 50%, rgba(255,255,255,.98) 0 5%,
    color-mix(in srgb, var(--bre-track-accent) 30%, white) 13%,
    color-mix(in srgb, var(--bre-track-accent) 48%, transparent) 31%,
    color-mix(in srgb, var(--bre-track-accent) 16%, transparent) 53%, transparent 75%);
  filter: blur(2px) saturate(1.12);
}
body:not([data-ds-dark-theme]) .bre-effort-flare::before {
  background: linear-gradient(90deg, transparent, color-mix(in srgb, var(--bre-track-accent) 34%, transparent),
    #fff, color-mix(in srgb, var(--bre-track-accent) 58%, transparent), transparent);
  box-shadow: 0 0 7px color-mix(in srgb, var(--bre-track-accent) 50%, transparent);
}
body:not([data-ds-dark-theme]) .bre-effort-flare::after {
  background: linear-gradient(180deg, transparent, rgba(255,255,255,.94), transparent);
  box-shadow: 0 0 7px color-mix(in srgb, var(--bre-track-accent) 44%, transparent);
}
body:not([data-ds-dark-theme]) .bre-effort-knob {
  border-color: rgba(126,160,197,.32);
  box-shadow:
    0 0 0 2px rgba(58,124,207,.09),
    0 0 13px rgba(48,118,207,.3),
    0 3px 8px rgba(39,77,119,.18);
}
body:not([data-ds-dark-theme]) .bre-effort-slider[data-top] .bre-effort-track {
  animation-name: bre-effort-light-breathe;
}
body:not([data-ds-dark-theme]) .bre-effort-slider[data-top] .bre-effort-knob,
body:not([data-ds-dark-theme]) .bre-effort.is-dragging .bre-effort-knob {
  box-shadow:
    0 0 0 3px color-mix(in srgb, var(--bre-track-accent) 18%, transparent),
    0 0 18px color-mix(in srgb, var(--bre-track-accent) 42%, transparent),
    0 3px 8px rgba(39,77,119,.18);
}
@keyframes bre-effort-dark-breathe {
  0%, 100% { box-shadow: inset 0 1px 0 color-mix(in srgb, var(--bre-track-accent) 20%, transparent), 0 3px 10px rgba(8,25,55,.42); }
  50% { box-shadow: inset 0 1px 0 color-mix(in srgb, var(--bre-track-accent) 32%, transparent), 0 0 21px color-mix(in srgb, var(--bre-track-accent) 52%, transparent); }
}
@keyframes bre-effort-light-breathe {
  0%, 100% { box-shadow: inset 0 1px 0 rgba(255,255,255,.9), inset 0 0 0 1px color-mix(in srgb, var(--bre-track-accent) 16%, transparent),
    0 3px 10px color-mix(in srgb, var(--bre-track-accent) 13%, transparent); }
  50% { box-shadow: inset 0 1px 0 rgba(255,255,255,.96), inset 0 0 0 1px color-mix(in srgb, var(--bre-track-accent) 22%, transparent),
    0 0 19px color-mix(in srgb, var(--bre-track-accent) 24%, transparent); }
}
@keyframes bre-runner-cycle {
  from { background-position: 0 0; }
  to { background-position: 100% 0; }
}
.bre-effort.is-busy { opacity: .72; }
.bre-effort-input:disabled { cursor: wait; }
.bre-effort:not(.is-chibi) .bre-effort-track { animation: none; }
@media (prefers-reduced-motion: reduce) {
  .bre-effort-slider[data-top] .bre-effort-track { animation: none; }
  .bre-effort-knob,
  .bre-effort.is-chibi.is-dragging .bre-effort-knob,
  .bre-effort-canvas,
  .bre-effort-speed-canvas,
  .bre-effort-flare,
  .bre-effort.is-dragging .bre-effort-flare,
  .bre-effort-track::before { transition: none; }
  .bre-effort.is-chibi .bre-effort-knob { animation: none; }
}
/* The two-column plugin detail can be narrow even on a wide desktop. */
.bre-gallery-panel {
  --bre-active: var(--dsw-alias-state-business-primary, #4f73ff);
  --bre-line: var(--dsw-alias-stroke-secondary, rgba(121,126,145,.22));
  container: bre-gallery / inline-size;
  min-width: 0; margin-top: 0;
}
.bre-gallery-panel .bre-slider-setting-row { gap: 10px; }
.bre-gallery-panel .bre-slider-setting-description { line-height: 1.5; }
.bre-gallery-panel .bre-runner-settings { gap: 14px; }
.bre-gallery-panel .bre-runner-fields { gap: 8px; }
.bre-gallery {
  grid-column: 1 / -1; min-inline-size: 0; margin: 0; padding: 0; border: 0;
  color: var(--dsw-alias-label-primary);
}
.bre-gallery legend { font-size: 13px; font-weight: 600; line-height: 20px; margin-bottom: 8px; padding: 0; }
.bre-gallery-modes, .bre-gallery-grid { display: grid; gap: 8px; }
.bre-gallery-modes { grid-template-columns: repeat(2, minmax(0, 1fr)); margin-bottom: 10px; }
.bre-gallery-grid { grid-template-columns: repeat(5, minmax(0, 1fr)); }
.bre-gallery-choice { position: relative; display: flex; min-width: 0; cursor: pointer; }
.bre-gallery-choice > input[type=radio] {
  position: absolute; inset: 0; width: 100%; height: 100%; opacity: 0; cursor: pointer; margin: 0; z-index: 1;
}
.bre-gallery-card {
  display: flex; flex-direction: column; align-items: center; justify-content: center;
  position: relative; width: 100%; min-width: 0; box-sizing: border-box;
  border: 1px solid var(--bre-line); border-radius: 10px; color: inherit;
  padding: 6px 4px; gap: 3px; background-color: transparent;
  transition: border-color 120ms ease, background-color 120ms ease;
}
.bre-gallery-modes .bre-gallery-card { min-height: 34px; padding-inline: 19px; }
.bre-gallery-grid .bre-gallery-card {
  justify-content: flex-start; overflow: hidden;
  background-image: radial-gradient(ellipse at 50% 43%, color-mix(in srgb, var(--bre-track-accent) 17%, transparent), transparent 73%);
}
.bre-gallery-name { font-size: 12px; line-height: 16px; text-align: center; overflow-wrap: anywhere; }
.bre-gallery-portrait {
  display: block; width: 56px; max-width: 100%; aspect-ratio: 8 / 11; flex: none;
  background-repeat: no-repeat; background-size: calc(var(--bre-runner-frames) * 100%) 100%;
  background-position: 0 0; animation: bre-runner-cycle ${RUNNER_LOOP_MS}ms steps(var(--bre-runner-frames), jump-none) infinite;
}
.bre-gallery-choice > input:checked + .bre-gallery-card {
  border-color: var(--bre-active); box-shadow: inset 0 0 0 1px var(--bre-active);
  background-color: color-mix(in srgb, var(--bre-active) 7%, transparent); font-weight: 600;
}
.bre-gallery-choice > input:checked + .bre-gallery-card::after {
  content: ""; position: absolute; top: 5px; right: 5px; width: 13px; height: 13px;
  border-radius: 50%; background: var(--bre-active);
}
.bre-gallery-choice > input:checked + .bre-gallery-card::before {
  content: ""; position: absolute; top: 7px; right: 9px; width: 3px; height: 6px; z-index: 1;
  border: solid white; border-width: 0 1.5px 1.5px 0; transform: rotate(45deg);
}
.bre-gallery-choice > input:focus-visible + .bre-gallery-card { outline: 2px solid var(--bre-active); outline-offset: 2px; }
@media (hover: hover) {
  .bre-gallery-choice:hover .bre-gallery-card { border-color: var(--bre-active); }
  .bre-gallery-choice:hover .bre-gallery-portrait { animation-duration: ${RUNNER_DRAG_LOOP_MS}ms; }
}
.bre-gallery-panel .bre-runner-demo { min-width: 0; padding-block: 0; }
.bre-gallery-panel .bre-gallery + .bre-runner-demo { grid-column: 1 / -1; }
.bre-gallery-preview {
  display: flex; align-items: baseline; justify-content: space-between; flex-wrap: wrap;
  color: var(--dsw-alias-label-secondary); font-size: 12px; line-height: 18px; gap: 4px; margin: 0 -14px 8px;
}
.bre-gallery-preview strong { color: var(--dsw-alias-label-primary); font-weight: 600; }
@container bre-gallery (max-width: 449px) {
  .bre-gallery-grid { grid-template-columns: repeat(4, minmax(0, 1fr)); }
}
@container bre-gallery (max-width: 355px) {
  .bre-gallery-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); }
  .bre-gallery-panel .bre-slider-setting-row { align-items: flex-start; }
}
@container bre-gallery (max-width: 286px) {
  .bre-gallery-grid { grid-template-columns: repeat(2,minmax(0,1fr)); }
  .bre-gallery-panel .bre-slider-setting-row { flex-wrap: wrap; }
  .bre-gallery-panel .bre-runner-fields select, .bre-gallery-panel .bre-runner-fields input { width: 100%; }
}
@media (prefers-reduced-motion: reduce) {
  .bre-gallery-portrait { animation: none; }
  .bre-gallery-card { transition: none; }
}
@media (forced-colors: active) {
  .bre-gallery-choice > input:checked + .bre-gallery-card { border: 2px solid Highlight; }
  .bre-gallery-choice > input:focus-visible + .bre-gallery-card { outline-color: Highlight; }
}
`
