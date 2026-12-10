import { assert, is } from '@kalisio/common-core/predicates'

export const renderCacheKey = Symbol('renderCacheKey')

export function computeStandardSize (params) {
  return computeShapeSize(params, 2)
}

export function computeShapeSize (params, radiusFactor) {
  const { size, radius } = params
  if (size !== undefined) {
    const width = size?.[0]
    const height = size?.[1]
    assert.all([
      { value: width, validator: is.positive, message: 'width must be a positive number' },
      { value: height, validator: is.positive, message: 'height must be a positive number' }
    ])
    return { width, height }
  }
  if (radius !== undefined) {
    // The radius factor and the aspect ratio (width / height) of each builder can be overridden by the caller
    const { radiusFactor: factor = radiusFactor, aspectRatio = 1 } = params
    assert.all([
      { value: radius, validator: is.positive, message: 'radius must be a positive number' },
      { value: factor, validator: is.positive, message: 'radiusFactor must be a positive number' },
      { value: aspectRatio, validator: is.positive, message: 'aspectRatio must be a positive number' }
    ])
    // Sizes can be rounded to whole pixels, e.g. to keep the outline sharp
    const round = params.roundSize ? Math.round : (value) => value
    const height = round(radius * factor)
    const width = round(radius * factor * aspectRatio)
    assert.that(Math.min(width, height), (smallestDimension) => is.positive(smallestDimension) && Number.isFinite(Math.max(width, height)), 'radius must produce a positive finite dimension')
    return { width, height }
  }
  return { width: 50, height: 50 }
}

// Gives a default transformation to the icon and text overlays of a shape definition, for instance to better center them
// in the shape geometry. A transformation set by the caller replaces it, the overlay origin is left unchanged.
export function setDefaultOverlayTransform (definition, transform) {
  const { icon, text } = definition
  return {
    ...definition,
    icon: icon && { ...icon, transform: icon.transform ?? transform },
    text: text && { ...text, transform: text.transform ?? transform }
  }
}

// An inner stroke is drawn inside the geometry, so that no room is required around it
export function getStrokeMargin (stroke) {
  if (!stroke || stroke.alignment === 'inner') return 0
  return stroke.width ?? 1
}

export function setupStandardShape (params, shape, computeSize = computeStandardSize) {
  return {
    ...computeSize(params),
    margin: getStrokeMargin(params.stroke),
    shape,
    icon: params.icon,
    text: params.text,
    style: params.style
  }
}
