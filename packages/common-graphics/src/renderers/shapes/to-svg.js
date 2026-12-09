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

function toScale (height) {
  assert.that(height, is.positive, 'height must be a positive number')
  return 100 / height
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
  const geometry = text || icon ? svg.element('g', {}, [params.shape, text, icon]) : params.shape
  const markup = svg.create(attributes, [toSVGStyleElement(params), geometry])
  if (params.key) {
    svgCache.set(params.key, markup)
    logger.debug(`SVG '${params.key}' cached`)
  }
  return markup
}

export function toSVGStyleElement (params) {
  return params.style ? svg.element('style', {}, svg.escape(params.style)) : ''
}

export function toSVGTextElement (params) {
  const { text, height } = params
  if (is.empty(text?.label)) return ''
  const size = (text.size ?? 12) * toScale(height)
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
    cursor: text.cursor || undefined,
    // Preserve the text element's existing transform in addition to the overlay transform.
    transform
  }
  return toSVGOverlayElement(svg.element('text', attributes, svg.escape(text.label)), text.origin, transform)
}

function toSVGOverlayElement (element, origin, transform) {
  const content = transform ? svg.element('g', { transform }, element) : element
  const [x, y] = origin ?? [50, 50]
  return svg.element('g', { transform: getSVGTransform({ translate: [x, y] }) }, content)
}

export function toSVGIconElement (params) {
  const { icon, height } = params
  if (!icon) return ''
  const classNames = toClassNames(icon.classes)
  if (!classNames && !icon.url && !icon.symbol) return ''

  let element
  if (classNames) {
    const size = (icon.size ?? 12) * toScale(height)
    const colorStyle = icon.color ? `color:${icon.color};` : ''
    const style = `font-size:${size}px;${colorStyle}`
    const iconElement = svg.element('i', { style, class: classNames }, '')
    const div = svg.element('div', {
      xmlns: 'http://www.w3.org/1999/xhtml',
      style: 'display:flex;align-items:center;justify-content:center;height:100%;width:100%;'
    }, iconElement)
    element = svg.element('foreignObject', { x: -50, y: -50, width: 100, height: 100 }, div)
  } else {
    const size = is.defined(icon.size) ? icon.size * toScale(height) : 100
    const offset = -size / 2
    const frame = { x: offset, y: offset, width: size, height: size }
    element = icon.symbol
      ? svg.element('svg', { ...frame, opacity: icon.opacity ?? 1, fill: icon.color ?? '#000000' }, svg.element('use', { href: icon.symbol }))
      : svg.element('image', { href: icon.url, ...frame, preserveAspectRatio: 'xMidYMid meet' })
  }
  return toSVGOverlayElement(element, icon.origin, getSVGTransform(icon.transform))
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
    'stroke-width': stroke.width ?? '1px',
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
