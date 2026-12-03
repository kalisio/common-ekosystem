import chroma from 'chroma-js'
import { assert, ensure, is, has } from '@kalisio/common-core/predicates'

export const CSS_COLORS = Object.freeze({ ...chroma.colors })
export const COLORS = Object.freeze(Object.keys(CSS_COLORS))

const DISTANCE_MODES = ['lab', 'rgb', 'oklab']

function distanceMetric (options) {
  assert.that(options, is.plainObject, 'options must be an object')
  const { mode = 'lab' } = options
  assert.that(mode, value => is.oneOf(value, DISTANCE_MODES), 'mode must be lab, rgb or oklab')
  return (a, b) => chroma.distance(a, b, mode)
}

function pick (value, colors, metric, isBetter) {
  const ref = chroma(value)
  let best = colors[0]
  let bestScore = metric(ref, best)
  for (let i = 1; i < colors.length; i++) {
    const score = metric(ref, colors[i])
    if (isBetter(score, bestScore)) {
      best = colors[i]
      bestScore = score
    }
  }
  return best
}

export const color = {

  is (value) {
    return chroma.valid(value)
  },

  hex (value) {
    ensure.that(value, color.is, 'value must be a color')
    // Don't use chroma's default 'auto' mode: it only drops alpha when it is exactly 1,
    // so e.g. alpha 0.999 gives '#ff0000ff' instead of '#ff0000', which breaks equality checks.
    // Format as 'rgba' and strip a trailing 'ff' to canonicalize every opaque-looking color.
    const hex = chroma(value).hex('rgba')
    return hex.endsWith('ff') ? hex.slice(0, -2) : hex
  },

  nearest (value, colors = COLORS, options = {}) {
    assert.all([
      { value, validator: color.is, message: 'value must be a color' },
      { value: colors, validator: is.nonEmptyArray, message: 'colors must be a non empty array' }
    ])
    return pick(value, colors, distanceMetric(options), (a, b) => a < b)
  },

  farthest (value, colors = COLORS, options = {}) {
    assert.all([
      { value, validator: color.is, message: 'value must be a color' },
      { value: colors, validator: is.nonEmptyArray, message: 'colors must be a non empty array' }
    ])
    return pick(value, colors, distanceMetric(options), (a, b) => a > b)
  },

  contrast (value, light = 'white', dark = 'black', method = 'wcag') {
    assert.all([
      { value, validator: color.is, message: 'value must be a color' },
      { value: light, validator: color.is, message: 'light must be a color' },
      { value: dark, validator: color.is, message: 'dark must be a color' },
      { value: method, validator: value => is.oneOf(value, ['wcag', 'apca']), message: 'method must be wcag or apca' }
    ])
    const metric = method === 'apca'
      ? (background, foreground) => Math.abs(chroma.contrastAPCA(foreground, background))
      : chroma.contrast
    return pick(value, [light, dark], metric, (a, b) => a > b)
  },

  scale (options) {
    assert.that(options, (v) => has.key(v, 'colors'), 'options must have the colors property')
    let result = chroma.scale(options.colors)
    if (options.domain && !is.array(options.classes)) result = result.domain(options.domain)
    if (options.classes != null) result = result.classes(options.classes)
    return result
  }

}
