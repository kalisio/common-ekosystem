import { svg } from '../../../utilities/svg.js'
import { getSVGShapeAttributes, toSVGTitleElement } from '../to-svg.js'
import { computeShapeSize, setDefaultOverlayTransform, setupStandardShape } from '../helpers.js'

function computeTriangleSize (params) {
  return computeShapeSize(params, 2.05)
}

// Not exported, otherwise it would be registered as a shape. Overlays are moved by default to the centroid
// of the triangle, only the geometry being rotated by the variants.
function buildTriangle (params, translate) {
  const shape = svg.element('polygon', { points: '50 0, 100 100, 0 100', ...getSVGShapeAttributes(params) }, toSVGTitleElement(params))
  return setDefaultOverlayTransform(setupStandardShape(params, shape, computeTriangleSize), { translate })
}

export function triangle (params) {
  return buildTriangle(params, [0, 16.6667])
}

export function triangleDown (params) {
  return buildTriangle({ ...params, transform: { rotate: [180, 50, 50] } }, [0, -16.6667])
}

export function triangleRight (params) {
  return buildTriangle({ ...params, transform: { rotate: [90, 50, 50] } }, [-16.6667, 0])
}

export function triangleLeft (params) {
  return buildTriangle({ ...params, transform: { rotate: [270, 50, 50] } }, [16.6667, 0])
}
