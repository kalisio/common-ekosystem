import { assert, ensure, is } from '@kalisio/common-core/predicates'
import { math } from '@kalisio/common-core/utilities'
import { color, COLOR_BREWER } from '../utilities/color.js'
import { toSVG } from '../renderers/color-scale/to-svg.js'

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
    const defaultDomain = explicitClasses ? [explicitClasses[0], explicitClasses.at(-1)] : [0, 1]
    const effectiveDomain = domain === undefined ? defaultDomain : bounds(domain, 'domain')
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
    return toSVG(this, options, { fractionAt, intervalIndex })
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
