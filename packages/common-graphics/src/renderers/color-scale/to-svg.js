import { assert, conform, is, optional } from '@kalisio/common-core/predicates'
import { color } from '../../utilities/color.js'
import { svg } from '../../utilities/svg.js'

const SVG_ID_START = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz_'
const SVG_ID_CHARACTERS = SVG_ID_START + '0123456789.-'
const LABEL_ANCHORS = { left: 'start', center: 'middle', right: 'end' }
const TICK_LENGTH = 4

// Gradient IDs are interpolated into an unquoted url(#id) reference.
function isSvgId (value) {
  return is.nonEmptyString(value) && SVG_ID_START.includes(value[0]) &&
    Array.from(value).every(character => SVG_ID_CHARACTERS.includes(character))
}

const LABEL_SCHEMA = {
  text: is.string,
  size: optional(is.positive),
  color: optional(is.nonEmptyString),
  align: optional(value => is.oneOf(value, Object.keys(LABEL_ANCHORS)))
}

const TICKS_SCHEMA = {
  values: optional(value => is.array(value) && Array.from(value).every(is.number)),
  size: optional(is.positive),
  color: optional(is.nonEmptyString),
  format: optional(is.function)
}

const TOSVG_OPTIONS_SCHEMA = {
  width: optional(is.positive),
  height: optional(is.positive),
  orientation: optional(value => is.oneOf(value, ['horizontal', 'vertical'])),
  reverse: optional(is.boolean),
  distribution: optional(value => is.oneOf(value, ['proportional', 'uniform'])),
  samples: optional(value => is.integer(value) && value >= 2),
  id: optional(isSvgId),
  gutter: optional(is.nonNegative),
  label: optional(value => is.plainObject(value) && conform.schema(value, LABEL_SCHEMA)),
  ticks: optional(value => is.plainObject(value) && conform.schema(value, TICKS_SCHEMA))
}

function gradientId () {
  // Random IDs allow independently rendered SVGs to share an inline document.
  const words = globalThis.crypto.getRandomValues(new Uint32Array(4))
  return `color-scale-${Array.from(words, word => word.toString(16).padStart(8, '0')).join('')}`
}

function opacity (value) {
  return value.length === 9 ? color.rgba(value)[3] / 255 : undefined
}

function renderGradient (scale, bounds, { samples, vertical, flip, id = gradientId() }, fraction) {
  const stops = new Map(scale.sample(samples).map((value, index) => [index / (samples - 1), value]))
  if (scale.getDomain().length > 2) {
    // Keep explicit reference stops even when the uniform sample grid misses them.
    for (const { value, color } of scale.getStops()) {
      stops.set(fraction(value), color)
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

function renderIntervals (intervals, { width, height }, { vertical, flip, position }) {
  return intervals.map(({ min, max, color }) => {
    const start = position(flip ? max : min)
    const size = position(flip ? min : max) - start
    const geometry = vertical
      ? { x: 0, y: start, width, height: size }
      : { x: start, y: 0, width: size, height }
    return svg.element('rect', { ...geometry, fill: color.slice(0, 7), 'fill-opacity': opacity(color) })
  })
}

function horizontalTickAlign (position, width) {
  if (position === 0) return 'left'
  return position === width ? 'right' : 'center'
}

function renderLegend ({ width, height }, { gutter, label, ticks }, { vertical, position, domain, classes }) {
  const elements = []
  let left = 0
  let top = 0
  let right = width
  let bottom = height

  function include (x1, y1, x2, y2) {
    left = Math.min(left, x1)
    top = Math.min(top, y1)
    right = Math.max(right, x2)
    bottom = Math.max(bottom, y2)
  }

  function addText (text, { x, y, size, fill, align }) {
    // Reserve one em per code point plus a little room for glyph overhang.
    const textWidth = (Array.from(text).length + 0.25) * size
    const offset = { left: 0, center: textWidth / 2, right: textWidth }[align]
    include(x - offset, y - size, x - offset + textWidth, y + size / 4)
    elements.push(svg.element('text', {
      x,
      y,
      fill,
      'font-size': size,
      'font-family': 'sans-serif',
      'text-anchor': LABEL_ANCHORS[align]
    }, svg.escape(text)))
  }

  if (ticks) {
    const { values = classes ?? domain, size = 10, color = 'currentColor', format = String } = ticks
    assert.that(values, values => values.every(value => value >= domain[0] && value <= domain.at(-1)), 'tick values must be within the domain')
    const halfStrokeX = vertical ? 0 : 0.5
    const halfStrokeY = 0.5 - halfStrokeX
    for (const value of values) {
      const axis = position(value)
      const text = format(value)
      assert.that(text, is.string, 'tick formatter must return a string')
      const line = vertical
        ? { x1: width, y1: axis, x2: width + TICK_LENGTH, y2: axis }
        : { x1: axis, y1: height, x2: axis, y2: height + TICK_LENGTH }
      include(line.x1 - halfStrokeX, line.y1 - halfStrokeY, line.x2 + halfStrokeX, line.y2 + halfStrokeY)
      elements.push(svg.element('line', { ...line, stroke: color }))
      if (text === '') continue
      const labelPosition = vertical
        ? { x: line.x2 + gutter, y: axis + size * 0.375, align: 'left' }
        : { x: axis, y: line.y2 + gutter + size, align: horizontalTickAlign(axis, width) }
      addText(text, { ...labelPosition, size, fill: color })
    }
  }

  if (label?.text) {
    const { text, size = 12, color = 'currentColor', align = 'left' } = label
    const x = { left: 0, center: width / 2, right: width }[align]
    addText(text, { x, y: top - gutter - size / 4, size, fill: color, align })
  }
  return { elements, left, top, width: right - left, height: bottom - top }
}

function uniformFraction (classes, value, { fractionAt, intervalIndex }) {
  const index = intervalIndex(classes, value)
  const progress = fractionAt(classes[index], classes[index + 1], value)
  return (index + progress) / (classes.length - 1)
}

export function toSVG (scale, options, positioning) {
  assert.that(options, value => is.plainObject(value) && conform.schema(value, TOSVG_OPTIONS_SCHEMA), 'invalid SVG rendering options')
  const {
    id,
    label,
    ticks,
    width = 200,
    height = 20,
    gutter = 4,
    samples = 256,
    orientation = 'horizontal',
    distribution = 'proportional',
    reverse = false
  } = options
  const vertical = orientation === 'vertical'
  const flip = vertical !== reverse
  const bounds = { width, height }
  const domain = scale.getDomain()
  const classes = scale.getClasses()
  const fraction = classes && distribution === 'uniform'
    ? value => uniformFraction(classes, value, positioning)
    : value => positioning.fractionAt(domain[0], domain.at(-1), value)
  function position (value) {
    const t = fraction(value)
    return (vertical ? height : width) * (flip ? 1 - t : t)
  }
  const intervals = scale.getIntervals()
  const bar = intervals
    ? renderIntervals(intervals, bounds, { vertical, flip, position })
    : renderGradient(scale, bounds, { samples, vertical, flip, id }, fraction)
  const legend = renderLegend(bounds, { label, ticks, gutter }, { vertical, position, domain, classes })
  return svg.create({
    width: legend.width,
    height: legend.height,
    viewBox: `${legend.left} ${legend.top} ${legend.width} ${legend.height}`,
    'shape-rendering': intervals ? 'crispEdges' : undefined
  }, [...bar, ...legend.elements])
}
