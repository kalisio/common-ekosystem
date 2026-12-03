import { assert, conform, ensure, is, optional } from '@kalisio/common-core/predicates'
import { math } from '@kalisio/common-core/utilities'
import { color, COLOR_BREWER } from '../utilities/color.js'
import { svg } from '../utilities/svg.js'

const SVG_ID_START = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz_'
const SVG_ID_CHARACTERS = SVG_ID_START + '0123456789.-'

// Gradient IDs are interpolated into an unquoted url(#id) reference.
function isSvgId (value) {
  return is.nonEmptyString(value) && SVG_ID_START.includes(value[0]) &&
    Array.from(value).every(character => SVG_ID_CHARACTERS.includes(character))
}

const TOSVG_OPTIONS_SCHEMA = {
  width: optional(is.positive),
  height: optional(is.positive),
  orientation: optional(value => is.oneOf(value, ['horizontal', 'vertical'])),
  reverse: optional(is.boolean),
  samples: optional(value => is.integer(value) && value >= 2),
  id: optional(isSvgId)
}

function referenceColors (value) {
  if (is.string(value)) {
    const name = Object.keys(COLOR_BREWER).find(name => name.toLowerCase() === value.toLowerCase())
    ensure.that(name, is.defined, 'unknown ColorBrewer collection')
    return COLOR_BREWER[name].map(value => color.hex(value))
  }
  ensure.that(value, is.nonEmptyArray, 'colors must be a non-empty array or a ColorBrewer name')
  return Array.from(value, value => color.hex(value))
}

function isIncreasing (values) {
  return values.length >= 2 && values.every((value, index) => is.number(value) && (index === 0 || value > values[index - 1]))
}

function bounds (values, name) {
  assert.that(values, is.array, `${name} must be an array`)
  const copy = Array.from(values)
  ensure.that(copy, isIncreasing, `${name} must contain at least two finite, strictly increasing values`)
  return copy
}

function fractionAt (min, max, value) {
  const span = max - min
  return is.number(span) ? (value - min) / span : (value / 2 - min / 2) / (max / 2 - min / 2)
}

function positions (min, max, count) {
  return Array.from({ length: count }, (_, index) => math.linear(count === 1 ? 0.5 : index / (count - 1), min, max))
}

function intervalIndex (boundaries, value) {
  let low = 0
  let high = boundaries.length - 1
  while (high - low > 1) {
    const middle = Math.floor((low + high) / 2)
    if (value < boundaries[middle]) high = middle
    else low = middle
  }
  return low
}

function continuousScale (colors, domain, mode) {
  const referenceRGBA = colors.map(value => {
    const [red, green, blue, alpha] = color.rgba(value)
    return [red, green, blue, alpha / 255]
  })
  const interpolate = color.scale({ colors: referenceRGBA, mode }).cache(false)
  const min = domain[0]
  const max = domain.at(-1)
  return value => {
    if (colors.length === 1 || value === min) return colors[0]
    if (value === max) return colors.at(-1)
    if (domain.length === 2) return color.hex(interpolate(fractionAt(min, max, value)))
    // Map each numerical interval to the corresponding segment of the uniform Chroma scale.
    const index = intervalIndex(domain, value)
    if (value === domain[index]) return colors[index]
    const fraction = fractionAt(domain[index], domain[index + 1], value)
    return color.hex(interpolate((index + fraction) / (colors.length - 1)))
  }
}

function gradientId () {
  // Random IDs allow independently rendered SVGs to share an inline document.
  const words = globalThis.crypto.getRandomValues(new Uint32Array(4))
  return `color-scale-${Array.from(words, word => word.toString(16).padStart(8, '0')).join('')}`
}

function opacity (value) {
  return value.length === 9 ? color.rgba(value)[3] / 255 : undefined
}

function renderGradient (scale, bounds, { samples, vertical, flip, id = gradientId() }) {
  const stops = new Map(scale.sample(samples).map((value, index) => [index / (samples - 1), value]))
  const domain = scale.getDomain()
  if (domain.length > 2) {
    // Keep explicit reference stops even when the uniform sample grid misses them.
    for (const { value, color } of scale.getStops()) {
      stops.set(fractionAt(domain[0], domain.at(-1), value), color)
    }
  }
  const start = flip ? 1 : 0
  const end = 1 - start
  const gradient = svg.element('linearGradient', {
    id,
    x1: vertical ? 0 : start,
    y1: vertical ? start : 0,
    x2: vertical ? 0 : end,
    y2: vertical ? end : 0
  }, [...stops].sort(([a], [b]) => a - b).map(([offset, value]) => svg.element('stop', {
    offset,
    'stop-color': value.slice(0, 7),
    'stop-opacity': opacity(value)
  })))
  return [svg.element('defs', {}, gradient), svg.element('rect', { ...bounds, fill: `url(#${id})` })]
}

function renderIntervals (intervals, { width, height }, { vertical, flip }) {
  const min = intervals[0].min
  const max = intervals.at(-1).max
  const length = vertical ? height : width
  function edge (value) {
    const fraction = fractionAt(min, max, value)
    return length * (flip ? 1 - fraction : fraction)
  }
  return intervals.map(({ min, max, color }) => {
    const start = edge(flip ? max : min)
    const size = edge(flip ? min : max) - start
    const geometry = vertical
      ? { x: 0, y: start, width, height: size }
      : { x: start, y: 0, width: size, height }
    return svg.element('rect', { ...geometry, fill: color.slice(0, 7), 'fill-opacity': opacity(color) })
  })
}

export class ColorScale {
  #options
  #continuous
  #classColors

  constructor (options = {}) {
    assert.that(options, is.plainObject, 'options must be a plain object')
    const { colors: source = 'Spectral', mode = 'rgb', clamp = true, noDataColor } = options
    assert.that(clamp, is.boolean, 'clamp must be a boolean')
    const colors = referenceColors(source)
    const { domain, classes } = options
    const explicitClasses = is.array(classes) ? bounds(classes, 'classes') : undefined
    const effectiveDomain = domain === undefined
      ? explicitClasses ? [explicitClasses[0], explicitClasses.at(-1)] : [0, 1]
      : bounds(domain, 'domain')
    ensure.that(effectiveDomain, value => value.length === 2 || value.length === colors.length, 'domain must have two bounds or one stop per color')
    const min = effectiveDomain[0]
    const max = effectiveDomain.at(-1)
    let boundaries = explicitClasses
    if (boundaries) {
      ensure.that(boundaries, value => value[0] === min && value.at(-1) === max, 'domain bounds must match class boundaries')
    } else if (classes !== undefined) {
      ensure.that(classes, is.positiveInteger, 'classes must be a positive integer or an array of boundaries')
      boundaries = positions(min, max, classes + 1)
      ensure.that(boundaries, isIncreasing, 'domain is too narrow for distinct class boundaries')
    }
    this.#options = {
      colors,
      domain: effectiveDomain,
      mode,
      classes: boundaries,
      clamp,
      noDataColor: noDataColor === undefined ? undefined : color.hex(noDataColor)
    }
    this.#continuous = continuousScale(colors, effectiveDomain, mode)
    if (boundaries) {
      const count = boundaries.length - 1
      this.#classColors = colors.length === count ? colors : positions(min, max, count).map(this.#continuous)
    }
    Object.freeze(this)
  }

  get (value) {
    const { domain, classes, clamp, noDataColor } = this.#options
    if (!is.number(value)) return noDataColor
    const min = domain[0]
    const max = domain.at(-1)
    if (!clamp && (value < min || value > max)) return noDataColor
    const bounded = math.clamp(value, min, max)
    return classes ? this.#classColors[intervalIndex(classes, bounded)] : this.#continuous(bounded)
  }

  sample (count) {
    ensure.that(count, is.positiveInteger, 'count must be a positive integer')
    const { domain } = this.#options
    return positions(domain[0], domain.at(-1), count).map(value => this.get(value))
  }

  toRGBA (count) {
    const samples = this.sample(count)
    const bytes = new Uint8Array(samples.length * 4)
    samples.forEach((value, index) => bytes.set(color.rgba(value), index * 4))
    return bytes
  }

  toSVG (options = {}) {
    assert.that(options, value => is.plainObject(value) && conform.schema(value, TOSVG_OPTIONS_SCHEMA), 'invalid SVG rendering options')
    const { width = 200, height = 20, orientation = 'horizontal', reverse = false, samples = 256, id } = options
    const vertical = orientation === 'vertical'
    const direction = { vertical, flip: vertical !== reverse }
    const bounds = { width, height }
    const intervals = this.getIntervals()
    const content = intervals
      ? renderIntervals(intervals, bounds, direction)
      : renderGradient(this, bounds, { ...direction, samples, id })
    return svg.create({
      ...bounds,
      viewBox: `0 0 ${width} ${height}`,
      'shape-rendering': intervals ? 'crispEdges' : undefined
    }, content)
  }

  reverse () {
    return new ColorScale({ ...this.#options, colors: this.getColors().reverse() })
  }

  getDomain () {
    return [...this.#options.domain]
  }

  getColors () {
    return [...this.#options.colors]
  }

  getClasses () {
    return this.#options.classes?.slice()
  }

  getStops () {
    const { colors, domain, classes } = this.#options
    if (classes) return undefined
    const stops = domain.length === 2 ? positions(domain[0], domain[1], colors.length) : domain
    return colors.map((color, index) => ({ value: stops[index], color }))
  }

  getIntervals () {
    const { classes } = this.#options
    return this.#classColors?.map((color, index) => ({ min: classes[index], max: classes[index + 1], color }))
  }
}
