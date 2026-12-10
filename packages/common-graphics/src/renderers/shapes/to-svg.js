import { assert, is } from '@kalisio/common-core/predicates'
import { getLogger } from '@kalisio/common-core/runtime'
import { cast, math } from '@kalisio/common-core/utilities'
import { svg } from '../../utilities/svg.js'

const logger = getLogger(['common-graphics', 'to-svg'])
const TRANSFORM_ORDER = ['rotate', 'translate', 'scale', 'skewX', 'skewY']

function toClassNames (classes) {
  if (is.array(classes)) return classes.filter(is.nonEmptyString).join(' ')
  return is.nonEmptyString(classes) ? classes : ''
}

// The margin is the stroke width in pixels. The viewBox is extended so that the geometry (0..100) is drawn
// in (size - margin) pixels, which leaves room for the half of the non-scaling stroke drawn outside it.
function toViewBoxMargin (size, margin) {
  return math.round(50 * margin / (size - margin), 4)
}

// Converts pixels into viewBox units along the Y axis, one unit being (height - margin) / 100 pixels (see toViewBoxMargin())
function toScale (height, margin = 0) {
  assert.that(height, is.positive, 'height must be a positive number')
  return 100 / (height - margin)
}

// With preserveAspectRatio="none" a non square shape stretches the X axis differently from the Y axis,
// overlays are scaled back along X by this factor so that a unit has the same length on both axes.
function toAspectRatioCorrection ({ width, height, margin = 0 }) {
  if (!is.positive(width) || !is.positive(height) || width === height) return 1
  return math.round((height - margin) / (width - margin), 4)
}

// Frame centered on the overlay origin
function toFrame (width, height) {
  return { x: math.round(-width / 2, 4), y: math.round(-height / 2, 4), width: math.round(width, 4), height: math.round(height, 4) }
}

export function toSVG (params, context) {
  assert.all([
    { value: params.width, validator: is.positive, message: 'width must be a positive number' },
    { value: params.height, validator: is.positive, message: 'height must be a positive number' }
  ])
  const { svgCache } = context
  if (params.key) {
    const cached = svgCache.get(params.key)
    if (cached) {
      logger.debug(`SVG '${params.key}' retrieved from cache`)
      return cached
    }
  }

  const margin = params.margin ?? 0
  const marginX = toViewBoxMargin(params.width, margin)
  const marginY = toViewBoxMargin(params.height, margin)
  const attributes = {
    width: params.width,
    height: params.height,
    viewBox: `${-marginX} ${-marginY} ${math.round(100 + marginX * 2, 4)} ${math.round(100 + marginY * 2, 4)}`,
    preserveAspectRatio: 'none',
    overflow: 'visible'
  }
  const text = toSVGTextElement(params)
  const icon = toSVGIconElement(params)
  const shape = toSVGClippedShape(params)
  const geometry = text || icon ? svg.element('g', {}, [shape, text, icon]) : shape
  const markup = svg.create(attributes, [toSVGStyleElement(params), geometry])
  if (params.key) {
    svgCache.set(params.key, markup)
    logger.debug(`SVG '${params.key}' cached`)
  }
  return markup
}

function hash (value) {
  // FNV-1a, enough to derive a stable identifier from the geometry markup
  let hashValue = 0x811c9dc5
  for (let index = 0; index < value.length; index++) {
    hashValue ^= value.charCodeAt(index)
    hashValue = Math.imul(hashValue, 0x01000193)
  }
  return (hashValue >>> 0).toString(36)
}

function hasInnerStroke (stroke) {
  return stroke?.alignment === 'inner' && stroke.color !== 'transparent'
}

// An inner stroke is drawn with twice its width and clipped by the geometry itself so that only its inner half remains.
// The clip path identifier is derived from the geometry, as the same SVG can be inserted many times in a document
// identical definitions sharing the same identifier are harmless.
export function toSVGClippedShape (params) {
  if (!hasInnerStroke(params.stroke)) return params.shape
  const id = `cg-clip-${hash(params.shape)}`
  return [
    svg.element('clipPath', { id }, params.shape),
    svg.element('g', { 'clip-path': `url(#${id})` }, params.shape)
  ].join('')
}

export function toSVGStyleElement (params) {
  return params.style ? svg.element('style', {}, svg.escape(params.style)) : ''
}

export function toSVGTextElement (params) {
  const { text, height, margin } = params
  if (is.empty(text?.label)) return ''
  const size = math.round((text.size ?? 12) * toScale(height, margin), 4)
  const transform = getSVGTransform(text.transform)
  const attributes = {
    'text-anchor': 'middle',
    'alignment-baseline': 'central',
    'font-size': `${size}px`,
    class: toClassNames(text.classes) || undefined,
    fill: text.color || undefined,
    'font-family': text.font || undefined,
    'font-style': text.style || undefined,
    'font-weight': text.weight || undefined,
    'font-variant': text.variant || undefined,
    cursor: text.cursor || undefined
  }
  return toSVGOverlayElement(svg.element('text', attributes, svg.escape(text.label)), text.origin, transform, toAspectRatioCorrection(params))
}

// The aspect ratio correction is applied before the overlay transform so that a rotation is not distorted
function toSVGOverlayElement (element, origin, transform, correction = 1) {
  const content = transform ? svg.element('g', { transform }, element) : element
  const [x, y] = origin ?? [50, 50]
  const scale = correction === 1 ? undefined : [correction, 1]
  return svg.element('g', { transform: getSVGTransform({ translate: [x, y], scale }) }, content)
}

export function toSVGIconElement (params) {
  const { icon, height, margin } = params
  if (!icon) return ''
  const classNames = toClassNames(icon.classes)
  if (!classNames && !icon.url && !icon.symbol) return ''

  const correction = toAspectRatioCorrection(params)
  // Width in overlay units covering the whole shape once scaled back along X
  const fullWidth = 100 / correction
  let element
  if (classNames) {
    const size = math.round((icon.size ?? 12) * toScale(height, margin), 4)
    const colorStyle = icon.color ? `color:${icon.color};` : ''
    const style = `font-size:${size}px;${colorStyle}`
    const iconElement = svg.element('i', { style, class: classNames }, '')
    const div = svg.element('div', {
      xmlns: 'http://www.w3.org/1999/xhtml',
      style: 'display:flex;align-items:center;justify-content:center;height:100%;width:100%;'
    }, iconElement)
    element = svg.element('foreignObject', toFrame(fullWidth, 100), div)
  } else {
    // An unsized icon fills the whole shape, its aspect ratio being preserved by the 'meet' behavior
    const frame = is.defined(icon.size)
      ? toFrame(icon.size * toScale(height, margin), icon.size * toScale(height, margin))
      : toFrame(fullWidth, 100)
    element = icon.symbol
      ? svg.element('svg', { ...frame, opacity: icon.opacity ?? 1, fill: icon.color ?? '#000000' }, svg.element('use', { href: icon.symbol }))
      : svg.element('image', { href: icon.url, ...frame, preserveAspectRatio: 'xMidYMid meet' })
  }
  return toSVGOverlayElement(element, icon.origin, getSVGTransform(icon.transform), correction)
}

export function toSVGTitleElement ({ label }) {
  return is.empty(label) ? '' : svg.element('title', {}, svg.escape(label))
}

export function getSVGStyleAttributes (params) {
  const attributes = { fill: params?.color, 'fill-opacity': params?.opacity }
  const stroke = params?.stroke
  if (!stroke || stroke.color === 'transparent') return attributes
  return {
    ...attributes,
    'vector-effect': 'non-scaling-stroke',
    'stroke-width': hasInnerStroke(stroke) ? 2 * (stroke.width ?? 1) : stroke.width ?? '1px',
    stroke: stroke.color || 'black',
    'stroke-opacity': stroke.opacity,
    'stroke-dasharray': stroke.dashArray || undefined,
    'stroke-dashoffset': stroke.dashOffset || undefined,
    'stroke-linecap': stroke.lineCap || undefined,
    'stroke-linejoin': stroke.lineJoin || undefined,
    'stroke-miterlimit': stroke.miterLimit || undefined
  }
}

export function getSVGTransform (transform) {
  const ordered = {}
  for (const name of TRANSFORM_ORDER) {
    const value = transform?.[name]
    if (!value) continue
    // Shape options historically allow SVG argument strings as well as numbers.
    const args = is.string(value) ? value.trim().split(/[\s,]+/) : value
    ordered[name] = is.array(args) ? args.map(arg => cast.number(arg)) : args
  }
  return svg.transform(ordered)
}

export function getSVGShapeAttributes (params) {
  return { ...getSVGStyleAttributes(params), transform: getSVGTransform(params.transform) }
}
