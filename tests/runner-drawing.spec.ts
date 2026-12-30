import { describe, expect, it, vi } from 'vitest'
import { drawRadiation } from '../src/client/animation/radiation.js'
import { drawRunningSpeedLinesOverlay, drawWinterSnowOverlay } from '../src/client/animation/runner-trail.js'
import { runnerIds, runnerSprites } from '../src/client/animation/runners.js'

describe('canvas draw calls (no browser or model request)', () => {
  it.each(runnerIds)('keeps coordinates finite and balances the drawing stack for %s', runner => {
    let depth = 0, strokes = 0
    function paint(...args: number[]) {
      if (!args.every(Number.isFinite)) throw Error(`non-finite coordinate: ${args}`)
      strokes++
    }
    const gradient = (...args: number[]) => {
      paint(...args)
      return { addColorStop: (at: number, color: string) => {
        if (!(at >= 0 && at <= 1) || /NaN|Infinity/.test(color)) throw Error(`bad gradient: ${color}`)
      } }
    }
    const context = {
      save() { depth++ }, restore() { depth-- }, beginPath() {}, closePath() {}, clip() {},
      moveTo: paint, lineTo: paint, fillRect: paint, clearRect: paint, rect: paint, rotate: paint, translate: paint,
      stroke: paint, fill: paint, createRadialGradient: gradient, createLinearGradient: gradient,
    } as unknown as CanvasRenderingContext2D
    const { family } = runnerSprites[runner]
    try {
      for (const dark of [true, false]) {
        vi.stubGlobal('document', { body: { hasAttribute: () => dark } })
        for (const progress of [0, 0.51, 1]) {
          drawRadiation(context, 240, 30, { progress, time: 1200, waveTime: 1300, particleDistance: 150,
            dragAmount: 1, family, chibi: true, runner })
          const count = runner === 'deepseek-winter'
            ? drawWinterSnowOverlay(context, 252, 58, 246, 234, 1200, 150, 1, dark)
            : drawRunningSpeedLinesOverlay(context, 240, 30, 240, 230, family, 1200, 150, 1, dark, 2)
          expect(count).toBeGreaterThan(0)
          expect(depth).toBe(0)
        }
      }
      expect(strokes).toBeGreaterThan(100)
    } finally { vi.unstubAllGlobals() }
  })
})
