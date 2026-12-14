const glyphs = ' .,:-+=*#%@'
const irisCenterX = 0.065
const irisCenterY = -0.017
const horizontalTravel = 0.23
const verticalTravel = 0.149
const minPupilRadius = 0.125
const maxPupilRadius = 0.24
const blinkCloseTime = 80
const blinkReopenTime = 104
const blinkDuration = 230
const noiseGlyphs = '.:;-=+#%'
const tearGlyphs = '!#%*+/08<>?[]@'
const rippleGlyphs = '.:+*'
const rippleDuration = 590
const revealDuration = 1080

const palettes = {
  dark: {
    pigments: {
      skin: [82, 48, 57, 203, 170, 161],
      lid: [81, 39, 47, 200, 127, 126],
      sclera: [94, 70, 72, 249, 237, 225],
      iris: [102, 29, 48, 250, 130, 133],
      irisLight: [109, 55, 62, 241, 194, 181],
      pupil: [39, 26, 34, 119, 99, 111],
      gloss: [99, 82, 94, 255, 247, 236],
    },
    ink: {},
    signal: {
      noise: '#edb1be', ghost: '#65eddb', fringe: '#ff5c91', ripple: '#a5ecff', rippleEcho: '#6dbaff',
      disturbance: ['#71e8dc', '#ff7b8e', '#e6c06c', '#bc9cf2', '#a1d879', '#87bfff'],
    },
  },
  light: {
    pigments: {
      skin: [181, 171, 151, 116, 115, 90],
      lash: [170, 171, 150, 39, 54, 41],
      lid: [93, 98, 103, 33, 41, 47],
      sclera: [57, 64, 69, 6, 8, 13],
      iris: [57, 139, 220, 19, 60, 148],
      irisLight: [79, 164, 243, 26, 89, 184],
      pupil: [242, 248, 255, 255, 255, 255],
      gloss: [223, 239, 255, 255, 255, 255],
    },
    // Keep the black sclera and the white pupil dense against the cream terminal.
    ink: {
      skin: [0.04, 0.64],
      lash: [0.35, 1],
      lid: [0.96, 0.36],
      sclera: [1, 0.92],
      iris: [1, 0.66],
      irisLight: [0.98, 0.67],
      pupil: [0.99, 0.91],
      gloss: [0.75, 1],
    },
    signal: {
      noise: '#516643', ghost: '#276b79', fringe: '#a33d68', ripple: '#9e3e10', rippleEcho: '#ac591b',
      disturbance: ['#17666f', '#a44364', '#946019', '#624692', '#4d6b32', '#305fa2'],
    },
  },
}

function limit(value, min = 0, max = 1) {
  return Math.min(max, Math.max(min, value))
}

function smooth(min, max, value) {
  const t = limit((value - min) / (max - min))
  return t * t * (3 - 2 * t)
}

function glow(value) {
  return Math.exp(-value * value)
}

function colorRamp([loR, loG, loB, hiR, hiG, hiB], [start = 0, end = 1] = []) {
  const steps = glyphs.length - 1
  return Array.from(glyphs, (_, index) => {
    const shade = start + (end - start) * index / steps
    const glyph = glyphs[Math.round(shade * steps)]
    const r = Math.round(loR + (hiR - loR) * shade)
    const g = Math.round(loG + (hiG - loG) * shade)
    const b = Math.round(loB + (hiB - loB) * shade)
    return { glyph, color: 'rgb(' + r + ',' + g + ',' + b + ')' }
  })
}

export function mountWorksEye(canvas, initialLight = false) {
  const context = canvas.getContext('2d', { alpha: false })
  if (!context) return

  function character(pigment, light) {
    return ramp[pigment][Math.round(limit(light) * (glyphs.length - 1))]
  }

  function surface(x, y, closedAmount = 0) {
    const seed = Math.sin(x * 719.7 + y * 293.3) * 43758.5453
    const grain = seed - Math.floor(seed) - 0.5
    const across = limit((x + 0.95) / 1.88)
    const openness = Math.sin(Math.PI * across)
    const mid = 0.054 - 0.126 * across + 0.047 * Math.sin(Math.PI * across)
    const openTop = mid - 0.375 * openness ** 0.73 * (0.88 + 0.29 * across)
      + 0.044 * Math.sin(2 * Math.PI * across)
    const openBottom = mid + 0.325 * openness ** 0.96
      - 0.022 * Math.sin(2 * Math.PI * across)
    const lidTravel = (openBottom - openTop) * closedAmount
    const top = openTop + lidTravel * 0.82
    const bottom = openBottom - lidTravel * 0.18
    const depth = Math.min(y - top, bottom - y)
    const corners = glow((x + 0.89) / 0.15) + 0.62 * glow((x - 0.86) / 0.10)
    const fibers = Math.sin(61 * x + 24 * y + 2 * Math.sin(19 * y))

    if (closedAmount === 1 || depth < 0 || x < -0.95 || x > 0.93) {
      const crease = glow((y - top + 0.102 + 0.024 * Math.sin(5.1 * x)) / 0.053)
      const lowerRidge = glow((y - bottom - 0.051) / 0.037)
      const cheek = glow((x + 0.45) / 0.72) * glow((y - openBottom - 0.19) / 0.18)
      const brow = glow((x - 0.07) / 0.93) * glow((y - openTop + 0.22) / 0.072)
      const lash = glow((y - top + 0.029) / 0.044) * (0.77 + 0.23 * fibers)
      if (lightTheme) {
        const lashLine = glow((y - top + 0.013) / 0.032) * (0.78 + 0.22 * fibers)
        const lowerLine = 0.64 * glow((y - bottom - 0.004) / 0.024)
        const contour = Math.max(lashLine, lowerLine) * smooth(0.12, 0.65, openness)
        if (contour > 0.29) return { mark: character('lash', contour) }
      }
      const warmGrain = grain * (0.24 + 0.15 * cheek)
      const light = 0.065 + 0.17 * crease + 0.20 * lowerRidge
        + 0.39 * cheek + 0.15 * brow + 0.026 * fibers + warmGrain - 0.34 * lash
      return { mark: character('skin', light) }
    }

    const upperShadow = smooth(-0.008, 0.185, y - top)
    const lidFade = smooth(0, 0.048, depth)
    const curve = 1 - 0.26 * Math.abs(x) ** 1.6
    const vessels = Math.pow(Math.max(0, Math.sin(15 * x - 24 * y + 3 * fibers)), 12)
      * smooth(0.35, 0.88, Math.abs(x))
    const base = (0.38 + upperShadow * 0.59) * curve * (0.47 + 0.53 * lidFade)
    const sclera = character(corners + vessels * 0.4 > 0.53 ? 'lid' : 'sclera',
      base + grain * 0.105 - 0.08 * vessels - 0.13 * corners)
    const rim = character('lid', 0.10 + 0.32 * upperShadow + 0.12 * grain)

    return {
      x, y, grain, upperShadow, lidFade,
      mark: depth < 0.017 ? rim : sclera,
    }
  }

  function iris(cell, offsetX, offsetY, turn) {
    const { x, y, grain, upperShadow, lidFade, mark } = cell
    const dx = (x - irisCenterX - offsetX) / turn
    const dy = y - irisCenterY - offsetY
    const radius = Math.hypot(dx, dy)
    const irisRadius = 0.50
    if (radius >= irisRadius) return mark

    const reflectionX = dx + 0.138 + offsetX * 0.38
    const reflectionY = dy + 0.131 + offsetY * 0.38
    const mainLight = glow(reflectionX / 0.060) * glow(reflectionY / 0.047)
    const secondary = glow((dx - 0.113 + offsetX * 0.40) / 0.042)
      * glow((dy - 0.154 + offsetY * 0.40) / 0.031)
    const reflection = mainLight * 0.96 + secondary * 0.57
    if (reflection > 0.23) {
      const mullion = Math.abs(reflectionX) < 0.008 ? 0.14 : 0
      return character('gloss', reflection * 0.81 + 0.22 - mullion + grain * 0.12)
    }

    if (radius < pupilRadius) {
      return character('pupil', 0.048 + reflection * 0.75 + grain * 0.055)
    }

    const angle = Math.atan2(dy, dx)
    const r = (radius - maxPupilRadius) / (irisRadius - maxPupilRadius)
    const streak = Math.sin(57 * angle + 9 * r + 2.6 * Math.sin(13 * angle - 11 * r))
    const fineStreak = Math.sin(123 * angle - 19 * r + 3 * Math.sin(32 * angle))
    const collarette = glow((r - 0.25 - 0.09 * Math.sin(21 * angle)) / 0.10)
    const border = 1 - smooth(0.83, 1, r)
    const patches = Math.sin(17 * angle + 4 * r + 1.3 * Math.sin(8 * angle))
    const reflectance = smooth(0.16, 0.83, 0.48 * streak + 0.4 * patches + 0.27 * fineStreak)
    const light = (0.64 + 0.16 * streak + 0.065 * fineStreak + 0.09 * collarette + 0.16 * reflectance)
      * (0.3 + 0.7 * border) * (0.38 + 0.62 * upperShadow)
      * (0.57 + 0.43 * lidFade) + 0.12 * grain + 0.06 * Math.sin(angle)
    return character(reflectance > 0.53 ? 'irisLight' : 'iris', light)
  }

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
  const gaze = { x: 0, y: 0 }
  let pointer = null
  let pupilRadius = maxPupilRadius
  let lightTheme
  let background
  let signal
  let ramp
  let cells = []
  let width = 0
  let height = 0
  let animation = 0
  let lastFrame = null
  let inView = false
  let blinkTimer = 0
  let blinkStart = null
  let closedAmount = 0
  let screenTimer = 0
  let screenEffect = null
  let lastTearAt = -Infinity
  let ripples = []
  let reveal = null

  function createReveal() {
    const slots = Array.from({ length: 12 }, (_, index) => 0.15 + (index + Math.random()) * 0.59 / 12)
    const patches = Array.from({ length: 12 }, (_, index) => ({
      x: (index % 4 + 0.10 + Math.random() * 0.8) / 4,
      y: (Math.floor(index / 4) + 0.10 + Math.random() * 0.8) / 3,
      aspect: 0.64 + Math.random() * 0.62,
      at: slots.splice(Math.floor(Math.random() * slots.length), 1)[0],
    }))

    const bursts = []
    for (let at = 0; at < 0.90; at += 0.046 + Math.random() * 0.137) {
      const blocks = Array.from({ length: 5 + Math.floor(Math.random() * 6) }, (_, index) => {
        const wide = index === 0
        const left = Math.random() * (wide ? 0.55 : 0.93)
        const top = Math.random() * (wide ? 0.73 : 0.90)
        return {
          left, top,
          right: left + (wide ? 0.31 + Math.random() * 0.12 : 0.05 + Math.random() * 0.28),
          bottom: top + (wide ? 0.12 + Math.random() * 0.08 : 0.026 + Math.random() * 0.148),
          shiftX: (0.035 + Math.random() * 0.121) * (Math.random() < 0.5 ? -1 : 1),
          shiftY: (0.015 + Math.random() * 0.035) * (Math.random() < 0.5 ? -1 : 1),
          density: !wide && Math.random() < 0.19 ? 0.14 : 0.56 + Math.random() * 0.34,
        }
      })
      bursts.push({ at, blocks, seed: Math.random() })
    }
    return { start: null, progress: 0, seed: Math.random(), patches, bursts: bursts.reverse() }
  }

  function revealDelay(x, y, grain) {
    let nearest = Infinity
    let delay = 0
    for (const patch of reveal.patches) {
      const distance = (x - patch.x) ** 2 + (y - patch.y) ** 2 * patch.aspect
      if (distance >= nearest) continue
      nearest = distance
      delay = patch.at
    }
    return delay + grain * 0.085
  }

  function paintRevealNoise(cell, opacity, burst, distortion) {
    const u = cell.screenX / width
    const v = cell.screenY / height
    const block = burst.blocks.find(({ left, right, top, bottom }) => u >= left && u <= right && v >= top && v <= bottom)
    const seed = reveal.seed + (block ? burst.seed : 0)
    const sample = Math.sin(cell.x * 71.7 + cell.y * 139.2 + seed * 73.9) * 43758.5453
    const grain = sample - Math.floor(sample)
    const density = block?.density ?? 0.39
    if (grain >= density) return

    const tone = grain / density
    const shiftX = (block?.shiftX ?? 0) * width * distortion
    const shiftY = (block?.shiftY ?? 0) * height * distortion
    context.fillStyle = tone > 0.86 ? signal.fringe : block ? signal.ghost : signal.noise
    context.globalAlpha = opacity * (0.23 + 0.53 * tone) * (0.52 + 0.48 * distortion)
    context.fillText(tearGlyphs[Math.floor(tone * tearGlyphs.length)], cell.screenX + shiftX, cell.screenY + shiftY)
  }

  function paintStatic(effect, strength) {
    const sweepY = height * (1.20 * effect.progress - 0.10)
    const thickness = height * 0.105
    context.fillStyle = signal.noise

    for (const { screenX, screenY } of cells) {
      const distance = Math.abs(screenY - sweepY)
      if (distance >= thickness) continue
      const seed = Math.sin(screenX * 0.843 + screenY * 1.17 + effect.seed * 43) * 43758.5453
      const grain = seed - Math.floor(seed)
      if (grain < 0.58) continue
      const falloff = 1 - smooth(0, thickness, distance)
      const glyph = noiseGlyphs[Math.floor((grain - 0.58) / 0.42 * noiseGlyphs.length)]
      context.globalAlpha = strength * falloff * (0.24 + 0.33 * grain)
      context.fillText(glyph, screenX, screenY)
    }
    context.globalAlpha = strength * 0.22
    context.fillRect(width * 0.06, sweepY, width * 0.88, 1)
    context.globalAlpha = 1
  }

  function createDisturbancePatches() {
    const colors = [...signal.disturbance]
    return Array.from({ length: 2 + Math.floor(Math.random() * 3) }, (_, index) => {
      const patchWidth = 0.15 + Math.random() ** 2.4 * 0.45
      const patchHeight = 0.061 + Math.random() ** 2.5 * 0.179
      const left = 0.025 + Math.random() * (0.95 - patchWidth)
      const top = 0.04 + Math.random() * (0.925 - patchHeight)
      const enters = index === 0 ? 0 : Math.random() * 0.59
      const [color] = colors.splice(Math.floor(Math.random() * colors.length), 1)
      return {
        left, top,
        right: left + patchWidth,
        bottom: top + patchHeight,
        enters,
        leaves: Math.min(1, enters + 0.27 + Math.random() * 0.34),
        shiftX: (Math.random() - 0.5) * 0.105,
        shiftY: (Math.random() - 0.5) * 0.065,
        seed: Math.random(),
        color,
        accent: colors[Math.floor(Math.random() * colors.length)],
      }
    })
  }

  function paintDisturbance(effect) {
    for (const patch of effect.patches) {
      const { left, top, right, bottom, enters, leaves } = patch
      const strength = smooth(enters, enters + 0.08, effect.progress)
        * (1 - smooth(leaves - 0.14, leaves, effect.progress))
      if (strength <= 0) continue

      const x = left * width
      const y = top * height
      const endX = right * width
      const endY = bottom * height
      context.fillStyle = background
      context.globalAlpha = strength * 0.73
      context.fillRect(x, y, endX - x, endY - y)
      context.fillStyle = patch.color
      context.globalAlpha = strength * 0.48
      context.fillRect(x, y + (endY - y) * 0.68, (endX - x) * 0.57, 1)

      const shiftX = patch.shiftX * width * strength
      const shiftY = patch.shiftY * height * strength
      for (const { screenX, screenY } of cells) {
        if (screenX < x || screenX > endX || screenY < y || screenY > endY) continue
        const sample = Math.sin(screenX * 0.41 + screenY * 0.73 + patch.seed * 127) * 43758.5453
        const grain = sample - Math.floor(sample)
        if (grain < 0.24) continue
        context.fillStyle = grain > 0.76 ? patch.accent : patch.color
        context.globalAlpha = strength * (0.34 + 0.56 * grain)
        context.fillText(tearGlyphs[Math.floor(grain * tearGlyphs.length)], screenX + shiftX, screenY + shiftY)
      }
    }
    context.globalAlpha = 1
  }

  function paintTearArtifacts(effect, strength, reversed) {
    const pattern = effect.seed + (reversed ? 0.38 : 0)
    for (const { y, thickness, packetLeft, packetWidth } of effect.bands) {
      const left = width * (reversed ? 1 - packetLeft - packetWidth : packetLeft)
      const right = left + width * packetWidth
      const top = height * (y - thickness * 0.68)
      const bottom = height * (y + thickness * 0.68)

      context.fillStyle = background
      context.globalAlpha = strength * 0.86
      context.fillRect(left, top, right - left, bottom - top)

      context.fillStyle = signal.ghost
      context.globalAlpha = strength * 0.68
      context.fillRect(left, top, right - left, 1)
      context.fillStyle = signal.fringe
      context.fillRect(left + width * 0.018, bottom, right - left, 2)

      for (const { screenX, screenY } of cells) {
        if (screenX < left || screenX > right || screenY < top || screenY > bottom) continue
        const seed = Math.sin(screenX * 0.397 + screenY * 0.977 + pattern * 89) * 43758.5453
        const grain = seed - Math.floor(seed)
        if (grain < 0.32) continue
        context.fillStyle = grain < 0.64 ? signal.ghost : signal.fringe
        context.globalAlpha = strength * (0.48 + 0.36 * grain)
        context.fillText(tearGlyphs[Math.floor(grain * tearGlyphs.length)], screenX, screenY)
      }
    }
    context.globalAlpha = 1
  }

  function paintRippleGlyph(glyph, x, y, opacity) {
    context.globalAlpha = opacity
    context.strokeText(glyph, x, y)
    context.fillText(glyph, x, y)
  }

  function paintRippleContour(x, y, radius, color, opacity, lineWidth) {
    if (opacity <= 0) return
    context.beginPath()
    context.arc(x, y, radius, 0, Math.PI * 2)
    context.strokeStyle = background
    context.lineWidth = lineWidth + Math.max(4, width * 0.017)
    context.globalAlpha = opacity * 0.9
    context.stroke()
    context.strokeStyle = color
    context.lineWidth = lineWidth
    context.globalAlpha = opacity
    context.stroke()
  }

  function paintRipples() {
    context.save()
    context.lineJoin = 'round'
    const thickness = Math.max(5, width / 48)
    const motionReduced = reduceMotion.matches

    for (const { x, y, progress } of ripples) {
      const centerX = x * width
      const centerY = y * height
      const spread = motionReduced ? 0 : 1 - (1 - progress) ** 2
      const radius = width * (0.032 + 0.197 * spread)
      const opacity = 1 - smooth(0.44, 1, progress)
      const echoProgress = limit((progress - 0.16) / 0.84)
      const echoRadius = width * (0.023 + 0.144 * (1 - (1 - echoProgress) ** 2))
      const echoOpacity = motionReduced ? 0
        : 0.82 * smooth(0, 0.12, echoProgress) * (1 - smooth(0.34, 1, echoProgress))

      paintRippleContour(centerX, centerY, echoRadius, signal.rippleEcho, echoOpacity, Math.max(1.5, width / 205))
      paintRippleContour(centerX, centerY, radius, signal.ripple, opacity, Math.max(2.5, width / 115))
      context.strokeStyle = background
      context.lineWidth = Math.max(2.7, width / 120)

      for (const { screenX, screenY } of cells) {
        const distance = Math.hypot(screenX - centerX, screenY - centerY)
        const strength = 1 - Math.abs(distance - radius) / thickness
        const echoStrength = 1 - Math.abs(distance - echoRadius) / (thickness * 0.72)
        const leadingAlpha = strength > 0 ? opacity * (0.52 + 0.46 * strength) : 0
        const echoAlpha = echoStrength > 0 ? echoOpacity * (0.5 + 0.5 * echoStrength) : 0
        const alpha = Math.max(leadingAlpha, echoAlpha)
        if (!alpha) continue

        const leading = leadingAlpha >= echoAlpha
        const weight = leading ? strength : echoStrength
        const glyph = rippleGlyphs[Math.min(rippleGlyphs.length - 1, Math.floor(weight * rippleGlyphs.length))]
        context.fillStyle = leading ? signal.ripple : signal.rippleEcho
        paintRippleGlyph(glyph, screenX, screenY, alpha)
      }
      if (progress < 0.29) {
        context.fillStyle = signal.ripple
        paintRippleGlyph('+', centerX, centerY, 1 - smooth(0.06, 0.29, progress))
      }
    }
    context.restore()
  }

  function paint() {
    context.globalAlpha = 1
    context.fillStyle = background
    context.fillRect(0, 0, width, height)
    const turn = 1 - 0.12 * Math.abs(gaze.x)
    const offsetX = gaze.x * horizontalTravel
    const offsetY = gaze.y * verticalTravel
    const bands = screenEffect?.bands
    const progress = screenEffect?.progress ?? 0
    const strength = bands
      ? smooth(0, 0.12, progress) * (1 - smooth(0.61, 1, progress))
      : Math.sin(Math.PI * progress)
    const reversed = progress >= 0.46
    const revealProgress = reveal?.progress ?? 1
    const burst = reveal?.bursts.find(({ at }) => at <= revealProgress)
    const distortion = 1 - smooth(0.07, 0.90, revealProgress)

    for (const cell of cells) {
      const visible = reveal ? smooth(cell.revealAt, cell.revealAt + 0.17, revealProgress) : 1
      if (visible < 1) paintRevealNoise(cell, 1 - visible, burst, distortion)
      if (visible === 0) continue
      const art = closedAmount ? surface(cell.x, cell.y, closedAmount) : cell.art
      const mark = art.x === undefined ? art.mark : iris(art, offsetX, offsetY, turn)
      if (mark.glyph === ' ') continue
      const band = bands?.find(({ y, thickness }) => Math.abs(cell.screenY / height - y) < thickness)
      const shift = band ? band.shift * width * strength * (reversed ? -0.68 : 1) : 0
      const x = cell.screenX + shift
      if (shift) {
        const separation = Math.sign(shift) * width * strength
        context.fillStyle = signal.ghost
        context.globalAlpha = 0.62 * strength
        context.fillText(mark.glyph, x - separation * 0.023, cell.screenY)
        context.fillStyle = signal.fringe
        context.globalAlpha = 0.52 * strength
        context.fillText(mark.glyph, x + separation * 0.018, cell.screenY)
        context.globalAlpha = 1
      }
      context.fillStyle = mark.color
      context.globalAlpha = visible
      context.fillText(mark.glyph, x, cell.screenY)
    }
    context.globalAlpha = 1
    if (bands) paintTearArtifacts(screenEffect, strength, reversed)
    else if (screenEffect?.patches) paintDisturbance(screenEffect)
    else if (screenEffect) paintStatic(screenEffect, strength)
    if (ripples.length) paintRipples()
  }

  function resize() {
    const rect = canvas.getBoundingClientRect()
    if (rect.width < 1 || rect.height < 1) return
    width = rect.width
    height = rect.height
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    canvas.width = Math.round(width * dpr)
    canvas.height = Math.round(height * dpr)
    context.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0)

    const columns = limit(Math.round(width / 6.15), 65, 112)
    const cellWidth = width / columns
    const rows = Math.round(height / (cellWidth * 1.53))
    const cellHeight = height / rows
    context.font = '600 ' + (cellWidth * 1.60) + 'px Consolas, Courier New, monospace'
    context.textAlign = 'center'
    context.textBaseline = 'middle'
    cells = []

    for (let row = 0; row < rows; row += 1) {
      const pixelY = (row + 0.5) * cellHeight
      const y = (2 * pixelY - height) / width
      for (let column = 0; column < columns; column += 1) {
        const pixelX = (column + 0.5) * cellWidth
        const x = 2 * pixelX / width - 1
        const seed = Math.sin(column * 71.21 + row * 16.73) * 43758.5453
        const grain = seed - Math.floor(seed)
        const revealAt = reveal ? revealDelay(pixelX / width, pixelY / height, grain) : 0
        cells.push({ x, y, screenX: pixelX, screenY: pixelY, art: surface(x, y), revealAt })
      }
    }
    paint()
    if (pointer) queuePaint()
    syncAnimations()
  }

  function eyeSpacePointer() {
    if (!pointer) return null
    const rect = canvas.getBoundingClientRect()
    if (!rect.width || !rect.height || rect.bottom <= 0 || rect.top >= window.innerHeight) return null
    const dx = pointer.x - (rect.left + rect.width / 2)
    const dy = pointer.y - (rect.top + rect.height / 2)
    // Use half the canvas width on both axes, as in the character renderer.
    return { x: 2 * dx / rect.width, y: 2 * dy / rect.width, verticalAim: dy / (0.39 * rect.height) }
  }

  function radiusFor(pointerInEye) {
    if (!pointerInEye) return maxPupilRadius
    const dx = pointerInEye.x - (irisCenterX + gaze.x * horizontalTravel)
    const dy = pointerInEye.y - (irisCenterY + gaze.y * verticalTravel)
    return minPupilRadius + (maxPupilRadius - minPupilRadius) * smooth(0, 1.1, Math.hypot(dx, dy))
  }

  function canAnimate() {
    return inView && width > 0 && !document.hidden && !reduceMotion.matches
  }

  function stopAmbientEffects() {
    window.clearTimeout(blinkTimer)
    window.clearTimeout(screenTimer)
    blinkTimer = 0
    screenTimer = 0
    blinkStart = null
    closedAmount = 0
    screenEffect = null
  }

  function syncAnimations() {
    if (canAnimate()) {
      if (reveal) {
        if (reveal.start === null) reveal.start = performance.now()
        queuePaint()
        return
      }
      if (!blinkTimer && blinkStart === null) {
        blinkTimer = window.setTimeout(startBlink, 4000 + Math.random() * 2000)
      }
      if (!screenTimer && !screenEffect) {
        screenTimer = window.setTimeout(startScreenEffect, 800 + Math.random() ** 1.25 * 1600)
      }
      return
    }

    const hadAmbientEffect = blinkStart !== null || screenEffect !== null
    stopAmbientEffects()
    const clearRipples = ripples.length && (!inView || document.hidden)
    if (clearRipples) ripples = []
    const resetReveal = reveal && (reduceMotion.matches || reveal.start !== null)
    if (resetReveal) {
      reveal = reduceMotion.matches ? null : { ...reveal, start: null, progress: 0 }
    }
    if (width && (hadAmbientEffect || clearRipples || resetReveal)) paint()
  }

  function startBlink() {
    blinkTimer = 0
    if (!canAnimate() || reveal) return
    if (screenEffect) {
      blinkTimer = window.setTimeout(startBlink, 400)
      return
    }
    blinkStart = performance.now()
    queuePaint()
  }

  function advanceBlink(timestamp) {
    const elapsed = timestamp - blinkStart
    const closing = smooth(0, blinkCloseTime, elapsed)
    const opening = smooth(blinkReopenTime, blinkDuration, elapsed)
    closedAmount = closing * (1 - opening)
    if (elapsed >= blinkDuration) {
      blinkStart = null
      syncAnimations()
    }
  }

  function startScreenEffect() {
    screenTimer = 0
    if (!canAnimate() || reveal) return
    if (blinkStart !== null) {
      screenTimer = window.setTimeout(startScreenEffect, 400)
      return
    }
    const start = performance.now()
    const choice = Math.random()
    const tear = choice > 0.82 && start - lastTearAt > 8500
    const sweep = choice < 0.21
    if (tear) lastTearAt = start
    const seed = Math.random()
    const verticalOffset = (seed - 0.5) * 0.12
    const direction = seed < 0.5 ? -1 : 1
    const bands = tear ? [
      { y: 0.14 + verticalOffset, thickness: 0.031, shift: 0.12 * direction, packetLeft: 0.51, packetWidth: 0.32 },
      { y: 0.30 + verticalOffset, thickness: 0.058, shift: -0.14 * direction, packetLeft: 0.07, packetWidth: 0.37 },
      { y: 0.46 + verticalOffset, thickness: 0.064, shift: 0.18 * direction, packetLeft: 0.55, packetWidth: 0.36 },
      { y: 0.62 + verticalOffset, thickness: 0.055, shift: -0.15 * direction, packetLeft: 0.18, packetWidth: 0.33 },
      { y: 0.80 + verticalOffset, thickness: 0.037, shift: 0.10 * direction, packetLeft: 0.45, packetWidth: 0.43 },
    ] : null
    const patches = tear || sweep ? null : createDisturbancePatches()
    const duration = patches ? 245 + Math.random() * 140 : tear ? 360 : 350
    screenEffect = { start, duration, seed, bands, patches, progress: 0 }
    queuePaint()
  }

  function advanceScreenEffect(timestamp) {
    screenEffect.progress = limit((timestamp - screenEffect.start) / screenEffect.duration)
    if (screenEffect.progress === 1) {
      screenEffect = null
      syncAnimations()
    }
  }

  function move(timestamp) {
    animation = 0
    const revealing = reveal?.start != null
    if (revealing) {
      reveal.progress = limit((timestamp - reveal.start) / revealDuration)
      if (reveal.progress === 1) {
        reveal = null
        syncAnimations()
      }
    }
    const blinking = blinkStart !== null
    const screenWasActive = screenEffect !== null
    const rippleWasActive = ripples.length > 0
    if (blinking) advanceBlink(timestamp)
    if (screenWasActive) advanceScreenEffect(timestamp)
    if (rippleWasActive) {
      for (const ripple of ripples) ripple.progress = limit((timestamp - ripple.start) / rippleDuration)
      ripples = ripples.filter(ripple => ripple.progress < 1)
    }
    const point = eyeSpacePointer()
    const effectWasActive = revealing || blinking || screenWasActive || rippleWasActive
    if (!effectWasActive && !point && gaze.x === 0 && gaze.y === 0 && pupilRadius === maxPupilRadius) {
      lastFrame = null
      return
    }
    const aimX = (point?.x ?? 0) / 0.86
    const aimY = point?.verticalAim ?? 0
    const reach = Math.max(1, Math.hypot(aimX, aimY))
    const targetX = aimX / reach
    const targetY = aimY / reach
    const elapsed = lastFrame === null ? 16 : timestamp - lastFrame
    const blend = reduceMotion.matches ? 1 : 1 - Math.exp(-elapsed / 58)
    gaze.x += (targetX - gaze.x) * blend
    gaze.y += (targetY - gaze.y) * blend

    const gazeSettled = Math.hypot(targetX - gaze.x, targetY - gaze.y) < 0.005
    if (gazeSettled) {
      gaze.x = targetX
      gaze.y = targetY
    }
    const targetRadius = radiusFor(point)
    pupilRadius += (targetRadius - pupilRadius) * blend
    const pupilSettled = Math.abs(targetRadius - pupilRadius) < 0.0015
    if (pupilSettled) pupilRadius = targetRadius

    paint()
    const settled = gazeSettled && pupilSettled
    lastFrame = settled ? null : timestamp
    if (!settled || reveal?.start != null || blinkStart !== null || screenEffect || ripples.length) queuePaint()
  }

  function queuePaint() {
    if (width && !animation) animation = window.requestAnimationFrame(move)
  }

  function aim(event) {
    if (!event.isPrimary) return
    pointer = { x: event.clientX, y: event.clientY }
    queuePaint()
  }

  function startRipple(event) {
    if (reveal) return
    const rect = canvas.getBoundingClientRect()
    if (!rect.width || !rect.height) return
    const x = event.clientX - rect.left
    const y = event.clientY - rect.top
    if (x < 0 || x > rect.width || y < 0 || y > rect.height) return
    const click = surface(2 * x / rect.width - 1, (2 * y - rect.height) / rect.width)
    if (click.x === undefined) return

    if (ripples.length === 4) ripples.shift()
    ripples.push({ x: x / rect.width, y: y / rect.height, start: performance.now(), progress: 0 })
    queuePaint()
  }

  function center() {
    pointer = null
    queuePaint()
  }

  function onScroll() {
    if (pointer) queuePaint()
  }

  function setLight(light) {
    if (lightTheme === light) return
    lightTheme = light
    const palette = light ? palettes.light : palettes.dark
    signal = palette.signal
    background = getComputedStyle(canvas).getPropertyValue('--eye-background').trim()
    ramp = Object.fromEntries(Object.entries(palette.pigments).map(([name, colors]) =>
      [name, colorRamp(colors, palette.ink[name])]
    ))
    stopAmbientEffects()
    ripples = []
    reveal = reduceMotion.matches ? null : createReveal()
    resize()
  }

  function release(event) {
    if (event.pointerType === 'touch') center()
  }

  const viewport = document.documentElement
  const observer = new ResizeObserver(resize)
  const visibilityObserver = new IntersectionObserver(entries => {
    inView = entries[entries.length - 1].isIntersecting
    syncAnimations()
  })
  window.addEventListener('pointermove', aim, { passive: true })
  window.addEventListener('pointerdown', aim, { passive: true })
  window.addEventListener('pointerup', release)
  window.addEventListener('pointercancel', center)
  window.addEventListener('blur', center)
  window.addEventListener('scroll', onScroll, { passive: true })
  canvas.addEventListener('click', startRipple)
  viewport.addEventListener('pointerleave', center)
  document.addEventListener('visibilitychange', syncAnimations)
  reduceMotion.addEventListener('change', syncAnimations)
  observer.observe(canvas)
  visibilityObserver.observe(canvas)
  setLight(initialLight)

  function dispose() {
    observer.disconnect()
    visibilityObserver.disconnect()
    window.clearTimeout(blinkTimer)
    window.clearTimeout(screenTimer)
    window.cancelAnimationFrame(animation)
    window.removeEventListener('pointermove', aim)
    window.removeEventListener('pointerdown', aim)
    window.removeEventListener('pointerup', release)
    window.removeEventListener('pointercancel', center)
    window.removeEventListener('blur', center)
    window.removeEventListener('scroll', onScroll)
    canvas.removeEventListener('click', startRipple)
    viewport.removeEventListener('pointerleave', center)
    document.removeEventListener('visibilitychange', syncAnimations)
    reduceMotion.removeEventListener('change', syncAnimations)
  }

  return { setLight, dispose }
}
