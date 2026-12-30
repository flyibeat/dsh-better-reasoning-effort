// Adapted from HanaAyane/dsh-reasoning-effort v1.0.2 (MIT). See LICENSE-HanaAyane.
import type { RunnerFamily, RunnerId } from './runners.js'
import {
  drawDragTrail, drawGlmFoxFireSparks, drawKimiLunarStars, drawMinimaxConchPearls, drawQwenCrystalPrisms,
  drawRunnerStreak, drawRunningSpeedLinesOverlay, drawWinterSnowOverlay, drawWinterSnowflakeTrail, effectColor,
} from './runner-trail.js'

export interface RadiationFrame {
  progress: number
  time: number
  waveTime: number
  particleDistance: number
  dragAmount: number
  family: RunnerFamily
  chibi: boolean
  runner?: RunnerId
}

export function drawRadiation(
  context: CanvasRenderingContext2D,
  width: number,
  height: number,
  { progress, time, waveTime, particleDistance, dragAmount, family, chibi, runner }: RadiationFrame,
): void {
  const origin = progress * width
  const isDark = document.body.hasAttribute('data-ds-dark-theme')
  const isWinterSnowRunner = runner === 'deepseek-winter'
  const isGemini = family === 'gemini'
  const tint = family === 'deepseek' ? undefined : effectColor(family, isDark)
  const waveTint = isGemini ? (isDark ? '172 198 255' : '89 108 183')
    : family === 'grok' ? (isDark ? '181 51 75' : '133 33 57') : tint
  const waveOpacity = isGemini ? (isDark ? 0.92 : 0.45) : 1
  const cell = 4

  context.clearRect(0, 0, width, height)
  if (origin <= 0) return

  context.save()
  context.beginPath()
  context.rect(0, 0, origin, height)
  context.clip()

  for (let x = 0; x < origin; x += cell) {
    const delta = x + cell * 0.5 - origin
    const distance = Math.abs(delta)
    const phaseA = distance / 10 - waveTime * 0.0074
    const phaseB = distance / 23 - waveTime * 0.0041 + 1.7
    const phaseC = distance / 40 - waveTime * 0.0022 + 3.4
    const sinA = Math.max(0, Math.sin(phaseA))
    const sinB = Math.max(0, Math.sin(phaseB))
    const sinC = Math.max(0, Math.sin(phaseC))
    const waveA = Math.pow(sinA, 2.6)
    const waveB = Math.pow(sinB, 3.2)
    const waveC = Math.pow(sinC, 4)
    const crest = Math.pow(sinA, 15) + Math.pow(sinB, 18) * 0.78
    const wave = Math.min(1, waveA * 0.76 + waveB * 0.58 + waveC * 0.32)
    const trail = 0.38 + 0.62 * Math.exp(-distance / Math.max(55, width * 0.72))
    const pillar = Math.pow(Math.max(0, Math.sin(x / 20 + time * 0.0016)), 3) * 0.27
    const columnEnergy = trail * (wave * 1.04 + pillar + crest * 0.32)

    if (columnEnergy > 0.012) {
      const nearness = Math.max(0, 1 - distance / Math.max(1, width * 0.78))
      // Pure ocean/ice blue channels for DeepSeek dark mode (zero violet drift)
      const red = isDark
        ? Math.round(24 + 86 * nearness + 42 * wave)
        : Math.round(28 + 58 * nearness + 15 * wave)
      const green = isDark
        ? Math.round(92 + 88 * nearness + 44 * crest)
        : Math.round(88 + 72 * nearness + 30 * crest)
      const blue = isDark
        ? Math.round(196 + 56 * nearness)
        : Math.round(182 + 62 * nearness)
      const alpha = isDark
        ? Math.min(0.88, columnEnergy * 0.72)
        : Math.min(0.62, columnEnergy * 0.54)
      context.fillStyle = `rgb(${waveTint ?? `${red} ${green} ${blue}`} / ${alpha * waveOpacity})`
      context.fillRect(x, 0, cell - 1, height)
    }

    for (let y = 0; y < height; y += cell) {
      const deltaY = y + cell * 0.5 - height * 0.5
      const radial = Math.hypot(delta / 38, deltaY / 11)
      const halo = Math.exp(-radial * 0.96) * 1.08
      const verticalShape = 0.58 + 0.42 * Math.cos((deltaY / height) * Math.PI)
      const grain = 0.72 + 0.28 * Math.sin(x * 0.73 + y * 1.31 + time * 0.006)
      const alpha = Math.min(0.96, (columnEnergy * 0.88 + halo + crest * 0.19) * verticalShape * grain)
      if (alpha < 0.035) continue

      const hot = Math.max(0, 1 - radial / 2.4)
      const red = isDark
        ? Math.round(32 + 104 * hot + 28 * wave + 24 * crest)
        : Math.round(25 + 72 * hot + 12 * wave)
      const green = isDark
        ? Math.round(112 + 94 * hot + 36 * crest)
        : Math.round(98 + 72 * hot + 24 * crest)
      const blue = isDark
        ? Math.round(204 + 51 * hot)
        : Math.round(194 + 56 * hot)
      context.fillStyle = `rgb(${waveTint ?? `${red} ${green} ${blue}`} / ${alpha * waveOpacity * (isDark ? 1 : 0.72)})`
      context.fillRect(x, y, cell - 1, cell - 1)
    }
  }

  const streakCount = isWinterSnowRunner ? 8 : 16
  for (let i = 0; i < streakCount; i += 1) {
    const travel =
      (particleDistance * (isWinterSnowRunner ? 0.62 : 0.9 + (i % 5) * 0.11) + i * 21) %
      Math.max(30, origin + 68)
    const particleX = origin - travel
    if (particleX < -36 || particleX > width + 16) continue
    const particleY = 3 + ((i * 13 + Math.sin(time * 0.003 + i) * 4.5) % Math.max(7, height - 6))
    const length = isWinterSnowRunner
      ? 4 + (i % 3) * 3 + dragAmount * 5
      : 14 + (i % 4) * 7 + dragAmount * 14
    const baseOpacity = isWinterSnowRunner
      ? 0.28 + (i % 4) * 0.07
      : 0.56 + (i % 5) * 0.095
    drawRunnerStreak(context, family, i, isDark, {
      start: particleX,
      end: particleX + length,
      y: particleY,
      height: !isWinterSnowRunner && i % 3 === 0 ? 2 : 1,
      opacity: Math.min(0.98, baseOpacity * (isGemini ? (isDark ? 0.92 : 0.78) : 1)),
    })
  }

  const glow = context.createRadialGradient(origin, height / 2, 0, origin, height / 2, 24)
  glow.addColorStop(0, isDark ? 'rgba(255,255,255,.86)' : 'rgba(255,255,255,.88)')
  glow.addColorStop(0.14, tint === undefined
    ? (isDark ? 'rgba(154,210,255,.58)' : 'rgba(162,210,255,.48)') : `rgb(${tint} / .54)`)
  glow.addColorStop(0.44, tint === undefined
    ? (isDark ? 'rgba(58,136,240,.3)' : 'rgba(37,112,207,.22)') : `rgb(${tint} / .28)`)
  glow.addColorStop(1, 'transparent')
  context.fillStyle = glow
  context.fillRect(origin - 26, 0, 52, height)

  // Anchor the 5-row slipstream behind the clamped thumb; non-winter runners keep sprinting speed lines active.
  const thumbMargin = chibi ? 10 : 14
  const thumbX = Math.max(thumbMargin, Math.min(origin, width - thumbMargin))
  const slipstreamAmount = isWinterSnowRunner
    ? dragAmount * 0.35
    : chibi
      ? Math.max(0.58, dragAmount)
      : dragAmount
  drawDragTrail(context, family, isDark, thumbX - 6, height, particleDistance, slipstreamAmount)

  if (family === 'kimi') {
    drawKimiLunarStars(context, width, height, origin, time, particleDistance, isDark)
  } else if (family === 'glm') {
    drawGlmFoxFireSparks(context, width, height, origin, time, particleDistance, isDark)
  } else if (family === 'qwen') {
    drawQwenCrystalPrisms(context, width, height, origin, time, particleDistance, isDark)
  } else if (family === 'minimax') {
    drawMinimaxConchPearls(context, width, height, origin, time, particleDistance, isDark)
  }

  if (isWinterSnowRunner) {
    drawWinterSnowflakeTrail(context, width, height, origin, thumbX - 4, time, particleDistance, dragAmount, isDark)
  }
  context.restore()
}
