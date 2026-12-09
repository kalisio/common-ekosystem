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
    assert.that(radius, is.positive, 'radius must be a positive number')
    const dimension = radius * radiusFactor
    assert.that(dimension, is.positive, 'radius must produce a positive finite dimension')
    return { width: dimension, height: dimension }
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

export function setupStandardShape (params, shape, computeSize = computeStandardSize) {
  return {
    ...computeSize(params),
    margin: params.stroke ? params.stroke.width ?? 1 : 0,
    shape,
    icon: params.icon,
    text: params.text,
    style: params.style
  }
}
